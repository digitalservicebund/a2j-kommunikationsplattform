import { authorizationCodeRequest } from "better-auth";
import type { OAuth2Tokens } from "better-auth/oauth2";
import {
  genericOAuth,
  type GenericOAuthConfig,
} from "better-auth/plugins/generic-oauth";
import { memoize } from "es-toolkit/compat";
import { Agent, fetch } from "undici";
import { z } from "zod";
import { serverConfig } from "~/core/config/config.server";
import { logger } from "~/core/services/logger.server";
import { AuthProvider } from "../auth.types";

const IdTokenClaimsSchema = z.object({
  sub: z.string(),
  "safe-id": z.optional(z.string()),
  name: z.optional(z.string()),
  email: z.optional(z.string()),
  email_verified: z.optional(z.boolean()),
  granted_privileges: z.optional(z.array(z.string())),
  //TODO: remove granted_privilege when it becomes granted_privileges
  granted_privilege: z.optional(z.array(z.string())),
});

type IdTokenClaims = z.infer<typeof IdTokenClaimsSchema>;

function decodeIdTokenClaims(idToken: string): IdTokenClaims {
  const jwtPayload = idToken.split(".")[1];
  const payloadJSON = Buffer.from(jwtPayload, "base64url").toString("utf-8");
  return IdTokenClaimsSchema.parse(JSON.parse(payloadJSON));
}

/**
 * Creates an OAuth `getUserInfo` implementation which retrieves all user
 * information from the ID token, synthesizing missing data required by
 * Better Auth if needed.
 */
export function makeGetUserInfo<P extends AuthProvider>(
  provider: P,
): NonNullable<GenericOAuthConfig<P>["getUserInfo"]> {
  return async (tokens) => {
    if (!tokens.idToken) {
      return null;
    }

    let claims: IdTokenClaims;
    try {
      claims = decodeIdTokenClaims(tokens.idToken);
    } catch (error) {
      logger.error({ error }, "Failed to decode ID token");
      return null;
    }

    logger.debug({ provider, claims }, "Received ID token claims");

    // BRAK/KomPla don't return a real email, so derive one from the "safe-id"
    // or "sub" claim — Better Auth requires a non-empty email per user.
    const safeIdOrSub = claims["safe-id"] ?? claims.sub ?? "UNKNOWN";
    const email =
      claims.email ??
      `${provider}-${safeIdOrSub}@no-email.kompla-justiz.internal`;

    return {
      ...claims,
      name: claims.name ?? safeIdOrSub,
      email,
      emailVerified: claims.email_verified ?? false,
    };
  };
}

/**
 * Creates an OAuth `mapProfileToUser` implementation which derives extra
 * user fields  from the user info (ID token claims) returned by `getUserInfo`.
 */
export function makeMapProfileToUser<P extends AuthProvider>(
  provider: P,
): NonNullable<GenericOAuthConfig<P>["mapProfileToUser"]> {
  return (profile) => ({
    authProvider: provider,
    safeId: profile["safe-id"],
    //TODO: remove granted_privilege when it becomes granted_privileges
    grantedPrivileges: profile.granted_privileges || profile.granted_privilege,
  });
}

/**
 * Exchanges a third-party IdP access token (e.g. BRAK / beA) for KomPla IdP
 * tokens using a Bearer JWT authorization grant request (RFC 8693).
 *
 * Returns the tokens in the shape Better Auth stores on the account. The
 * exchange response carries no ID token, so the one from the original login
 * is passed through (needed for user info and logout).
 *
 * @see: https://www.rfc-editor.org/rfc/rfc8693.html
 */
export async function exchangeForKomPlaIdpTokens(
  originalAccessToken: string,
  originalIdToken: string | undefined,
): Promise<OAuth2Tokens> {
  const config = serverConfig();

  let response = await globalThis.fetch(
    config.KOMPLA_IDP_OIDC_BRAK_TOKEN_ENDPOINT,
    {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: originalAccessToken,
        client_id: config.KOMPLA_IDP_OIDC_CLIENT_ID,
        scope: "kompla-api",
      }),
    },
  );

  // TODO: Remove fallback to RFC 8693 token exchange once the API was switched
  // to JWT Bearer authorization grants.
  if (!response.ok) {
    logger.warn(
      {
        responseStatus: response.status,
        responseBody: await response.text(),
      },
      "Bearer JWT authorization request (RFC 7523) failed, performing " +
        "temporary fallback to OAuth 2.0 Token Exchange (RFC 8693)",
    );

    response = await globalThis.fetch(
      config.KOMPLA_IDP_OIDC_BRAK_TOKEN_ENDPOINT,
      {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
          requested_token_type:
            "urn:ietf:params:oauth:token-type:refresh_token",
          subject_issuer: config.KOMPLA_IDP_OIDC_BRAK_SUBJECT_ISSUER,
          subject_token: originalAccessToken,
          client_id: config.KOMPLA_IDP_OIDC_CLIENT_ID,
          scope: "kompla-api",
        }),
      },
    );
  }

  if (!response.ok) {
    let responseBody: string;
    try {
      responseBody = await response.text();
    } catch {
      responseBody = "[Unable to read response body]";
    }
    logger.error(
      {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        body: responseBody,
      },
      "Token exchange failed",
    );
    throw new Error(
      `Token exchange failed with status ${response.status}: ${responseBody}`,
    );
  }

  // We trust the discovery response to conform to the OpenID Connect spec.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const result = (await response.json()) as {
    access_token: string;
    expires_in: number;
    refresh_expires_in: number;
    refresh_token: string;
    token_type: string;
    "not-before-policy": number;
    session_state: string;
    scope: string;
    issued_token_type: string;
  };

  const now = Date.now();
  return {
    tokenType: result.token_type,
    accessToken: result.access_token,
    refreshToken: result.refresh_token,
    accessTokenExpiresAt: new Date(now + result.expires_in * 1000),
    refreshTokenExpiresAt: new Date(now + result.refresh_expires_in * 1000),
    scopes: result.scope.split(" "),
    idToken: originalIdToken,
    raw: { ...result },
  };
}

/**
 * Creates an OAuth `getToken` implementation specialized for the BRAK
 * Identity Provider (beA), whose token endpoint requires a mutual TLS (mTLS)
 * connection with an approved client certificate.
 *
 * The BRAK access token is immediately exchanged for KomPla IdP tokens
 * (RFC 8693), which are what Better Auth stores on the account: the KomPla
 * API only accepts KomPla IdP tokens, and refreshing is routed to the KomPla
 * IdP as well (see brakTokenExchangePlugin.server.ts). The BRAK ID token is
 * kept for user info and logout.
 */
export function makeGetTokenFromBrakIdp(options: {
  clientId: string;
  clientSecret: string;
  scopes: string[];
  redirectURI: string;
}): NonNullable<GenericOAuthConfig<AuthProvider.BEA>["getToken"]> {
  const config = serverConfig();
  const discoveryUrl = `${config.BRAK_IDP_OIDC_ISSUER}/.well-known/openid-configuration`;

  /**
   * Returns an Undici `Agent` configured with the client certificate so that
   * we can pass it to `fetch`.
   */
  const getAgentWithClientCertificate = memoize(
    () =>
      new Agent({
        connect: {
          cert: config.BRAK_IDP_OIDC_CLIENT_CERTIFICATE,
          key: config.BRAK_IDP_OIDC_CLIENT_CERTIFICATE_KEY,
        },
      }),
  );

  /**
   * Resolves the token endpoint URL using the provider's discovery endpoint.
   *
   * NOTE: Better Auth does this as well, but does not expose the discovered
   * token URL to the `getToken` function, so we need to do it ourselves
   * separately. See: https://github.com/better-auth/better-auth/issues/11362
   */
  const discoverTokenUrl = memoize(async () => {
    try {
      const response = await fetch(discoveryUrl);
      if (!response.ok) {
        throw new Error(
          `Discovery request failed with status ${response.status}`,
        );
      }

      // We trust the discovery response to conform to the OpenID Connect spec.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const doc = (await response.json()) as { token_endpoint?: string };
      if (!doc.token_endpoint) {
        throw new Error("Discovery document has no 'token_endpoint'");
      }

      return doc.token_endpoint;
    } catch (error) {
      throw new Error("Failed to resolve BRAK IdP token endpoint", {
        cause: error,
      });
    }
  });

  return async function getToken({ code, codeVerifier, deviceId }) {
    const params = await authorizationCodeRequest({
      code,
      codeVerifier,
      deviceId,
      redirectURI: options.redirectURI,
      options: {
        clientId: options.clientId,
        clientSecret: options.clientSecret,
        scope: options.scopes,
      },
    });

    let tokenUrl: string;
    try {
      tokenUrl = await discoverTokenUrl();
    } catch (error) {
      // Remove the rejected Promise from the memoization cache so that
      // the token URL discovery is re-run the next time.
      discoverTokenUrl.cache.clear?.();
      throw error;
    }

    const response = await fetch(tokenUrl, {
      ...params,
      method: "POST",
      dispatcher: getAgentWithClientCertificate(),
    });

    if (!response.ok) {
      let responseBody: string;
      try {
        responseBody = await response.text();
      } catch {
        responseBody = "[Unable to read response body]";
      }
      throw new Error(
        `Token request failed with status ${response.status}: ${responseBody}`,
      );
    }

    // We trust the token response to conform to the OpenID Connect spec.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const data = (await response.json()) as {
      access_token: string;
      id_token: string;
    };

    return exchangeForKomPlaIdpTokens(data.access_token, data.id_token);
  };
}

/**
 * OAuth configuration for the BRAK Identiy Provier (beA Login).
 */
export function brakIdpOAuthConfig(): GenericOAuthConfig<AuthProvider.BEA> {
  const config = serverConfig();
  const clientId = config.BRAK_IDP_OIDC_CLIENT_ID;
  const clientSecret = config.BRAK_IDP_OIDC_CLIENT_SECRET;
  const discoveryUrl = `${config.BRAK_IDP_OIDC_ISSUER}/.well-known/openid-configuration`;
  const redirectURI = config.BRAK_IDP_OIDC_REDIRECT_URI;
  const scopes = ["openid"];

  return {
    providerId: AuthProvider.BEA,
    clientId,
    clientSecret,
    discoveryUrl,
    // Matches the redirect_uri registered with BRAK's IdP client;
    // auth.callback.tsx proxies to Better Auth's own callback handler.
    redirectURI: config.BRAK_IDP_OIDC_REDIRECT_URI,
    scopes,
    pkce: true,
    getUserInfo: makeGetUserInfo(AuthProvider.BEA),
    mapProfileToUser: makeMapProfileToUser(AuthProvider.BEA),
    getToken: makeGetTokenFromBrakIdp({
      clientId,
      clientSecret,
      scopes,
      redirectURI,
    }),
  };
}

export function komplaIdpOAuthConfig(): GenericOAuthConfig<AuthProvider.KOMPLA_IDP> {
  return {
    providerId: AuthProvider.KOMPLA_IDP,
    clientId: serverConfig().KOMPLA_IDP_OIDC_CLIENT_ID,
    clientSecret: serverConfig().KOMPLA_IDP_OIDC_CLIENT_SECRET,
    discoveryUrl: `${serverConfig().KOMPLA_IDP_OIDC_ISSUER}/.well-known/openid-configuration`,
    // Matches the redirect_uri registered with KomPla IdP's client;
    // auth.kompla-idp-callback.tsx proxies to Better Auth's own callback handler.
    redirectURI: serverConfig().KOMPLA_IDP_OIDC_REDIRECT_URI,
    scopes: ["openid"],
    pkce: true,
    getUserInfo: makeGetUserInfo(AuthProvider.KOMPLA_IDP),
    mapProfileToUser: makeMapProfileToUser(AuthProvider.KOMPLA_IDP),
  };
}

export function oAuthProvidersPlugin() {
  return genericOAuth({
    config: [brakIdpOAuthConfig(), komplaIdpOAuthConfig()],
  });
}
