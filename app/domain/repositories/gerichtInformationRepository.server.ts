import { AuthSession } from "~/core/services/auth/auth.types";
import { apiRequest } from "../../api/apiClient";
import {
  GerichtInformation,
  GerichtInformationSchema,
} from "../../api/schemas/gerichtInformation";

export function fetchGerichtInformation(
  authSession: AuthSession,
  gerichtId: string,
): Promise<GerichtInformation> {
  return apiRequest({
    authSession,
    path: `/api/v1/informationen/gerichte/${gerichtId}`,
    schema: GerichtInformationSchema,
  });
}
