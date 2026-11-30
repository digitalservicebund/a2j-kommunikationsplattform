import { data, Form, redirect, useSearchParams } from "react-router";
import {
  LoginError,
  LoginType,
  LogoutType,
} from "~/core/services/auth/auth.types.ts";
import { getAuthSession } from "~/core/services/auth/authSession.server";
import { useTranslations } from "~/core/translations/context";
import { toRootRelativeURLString } from "~/core/utils/urls";
import Button from "~/ui/components/Button";
import Icon from "~/ui/components/Icon";
import { PageMetadata } from "~/ui/components/PageMetadata";
import { Route } from "./+types/login";

// =============================================================================
// Loader
// =============================================================================

/**
 * Returns the URL that the app should redirect to after login, as passed
 * to the login page through the `next` query parameter. Cross-origin URLs
 * are ignored.
 */
function getNextURLAfterLogin(params: URLSearchParams, baseURL: URL) {
  const url = params.get("next") ?? "/";
  return toRootRelativeURLString(url, baseURL) ?? "/";
}

/**
 * Redirects away from the login page if the user is already logged in.
 */
export async function loader({ request, url }: Route.LoaderArgs) {
  const { searchParams } = url;
  const nextURL = getNextURLAfterLogin(searchParams, url);

  const userIsLoggedIn = !!(await getAuthSession(request));
  if (userIsLoggedIn) {
    throw redirect(nextURL);
  }

  return data({ nextURL });
}

// =============================================================================
// Component
// =============================================================================

export enum LoginStatus {
  LoggedOutAutomatically = LogoutType.Automatic,
  LoggedOutManually = LogoutType.ByUser,
  BeALoginFailed = LoginError.BeA,
  KomPlaIdpLoginFailed = LoginError.KomplaIdp,
}

function LoginStatusAlert({ status }: Readonly<{ status: string }>) {
  const t = useTranslations();
  switch (status) {
    case LoginStatus.LoggedOutAutomatically as string:
      return (
        <div className="kern-alert kern-alert--warning kern-my-md" role="alert">
          <div className="kern-alert__header">
            <Icon name="warning" size="small" />
            <span className="kern-title">
              {t.alerts.LOGOUT_AUTOMATIC_TITLE}
            </span>
          </div>
          <div className="kern-alert__body">
            <p className="kern-body">{t.alerts.LOGOUT_AUTOMATIC_MESSAGE}</p>
          </div>
        </div>
      );
    case LoginStatus.LoggedOutManually as string:
      return (
        <div className="kern-alert kern-alert--success kern-my-md" role="alert">
          <div className="kern-alert__header">
            <Icon name="success" size="small" />
            <span className="kern-title">
              {t.alerts.LOGOUT_BY_USER_MESSAGE}
            </span>
          </div>
        </div>
      );
    case LoginStatus.BeALoginFailed as string:
      return (
        <div className="kern-alert kern-alert--danger kern-my-md" role="alert">
          <div className="kern-alert__header">
            <Icon name="danger" size="small" />
            <span className="kern-title">{t.alerts.LOGIN_ERROR_BEA_TITLE}</span>
          </div>
          <div className="kern-alert__body">
            <p className="kern-body">{t.alerts.LOGIN_ERROR_BEA_MESSAGE}</p>
          </div>
        </div>
      );
    case LoginStatus.KomPlaIdpLoginFailed as string:
      return (
        <div className="kern-alert kern-alert--danger kern-my-md" role="alert">
          <div className="kern-alert__header">
            <Icon name="danger" size="small" />
            <span className="kern-title">
              {t.alerts.LOGIN_ERROR_KOMPLA_IDP_TITLE}
            </span>
          </div>
          <div className="kern-alert__body">
            <p className="kern-body">
              {t.alerts.LOGIN_ERROR_KOMPLA_IDP_MESSAGE}
            </p>
          </div>
        </div>
      );
    default:
      return null;
  }
}

export default function LoginPage({
  loaderData: { nextURL },
}: Route.ComponentProps) {
  const t = useTranslations();
  const [searchParams] = useSearchParams();

  const loginStatus = searchParams.get("status");

  return (
    <>
      <PageMetadata />

      <div className="flex items-center justify-center">
        <div className="max-w-[512px]">
          {loginStatus && <LoginStatusAlert status={loginStatus} />}

          <h1 className="kern-heading-medium text-center">
            {t.routes.login.headline}
          </h1>

          <p className="kern-subline kern-my-md text-center">
            {t.routes.login.intro}
          </p>

          <Form method="post" action="/action/login-user">
            <input type="hidden" name="next" value={nextURL} />
            <div className="kern-py-lg kern-gap-md flex flex-row flex-wrap items-start self-stretch">
              <Button
                type="submit"
                name="loginType"
                value={LoginType.BeA}
                appearance="primary"
                className="kern-btn--block"
                label={t.buttons.LOGIN_BUTTON_BEA}
              />
            </div>
          </Form>

          <Form method="post" action="/action/login-user">
            <input type="hidden" name="next" value={nextURL} />
            <Button
              type="submit"
              name="loginType"
              value={LoginType.KomplaIdp}
              appearance="secondary"
              className="kern-btn--block w-full"
              data-testid="kompla-idp-login-button"
              label={t.buttons.LOGIN_BUTTON_KOMPLA_IDP_LABEL}
            />
          </Form>
        </div>
      </div>
    </>
  );
}
