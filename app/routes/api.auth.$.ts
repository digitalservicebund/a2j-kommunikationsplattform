import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { auth } from "~/core/services/auth/betterAuth.server";

export const loader = ({ request }: LoaderFunctionArgs) =>
  auth.handler(request);
export const action = ({ request }: ActionFunctionArgs) =>
  auth.handler(request);
