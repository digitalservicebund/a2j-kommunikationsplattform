import type { LoaderFunctionArgs } from "react-router";
import { AuthProvider } from "~/core/services/auth/auth.types";
import { auth } from "~/core/services/auth/betterAuth.server";

/**
 * Keeps the redirect_uri registered with BRAK's IdP client stable by
 * forwarding this request to Better Auth's own OAuth2 callback handler.
 */
export const loader = ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const target = new URL(
    `/api/auth/callback/${AuthProvider.BEA}${url.search}`,
    url.origin,
  );
  return auth.handler(new Request(target, { headers: request.headers }));
};
