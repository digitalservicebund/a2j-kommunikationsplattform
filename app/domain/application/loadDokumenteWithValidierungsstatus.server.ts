import { AuthSession } from "~/core/services/auth/auth.types";
import type { Dokument } from "~/domain/entities/dokument";
import type { Validierungsstatus } from "~/domain/entities/validierungsstatus";
import { fetchDokumentValidierungsstatus } from "~/domain/repositories/dokumentRepository.server";

export type DokumentWithValidierungsstatus = Dokument & {
  validierungsstatus: Validierungsstatus;
};

/**
 * Adds each Dokument's Validierungsstatus (e.g. the virus check), which the
 * Dokumente list of the API doesn't include.
 */
export default function loadDokumenteWithValidierungsstatus(
  authSession: AuthSession,
  {
    verfahrenId,
    einreichungId,
    dokumente,
  }: { verfahrenId: string; einreichungId: string; dokumente: Dokument[] },
): Promise<DokumentWithValidierungsstatus[]> {
  return Promise.all(
    dokumente.map(async (dokument) => ({
      ...dokument,
      validierungsstatus: await fetchDokumentValidierungsstatus(authSession, {
        verfahrenId,
        einreichungId,
        id: dokument.id,
      }),
    })),
  );
}
