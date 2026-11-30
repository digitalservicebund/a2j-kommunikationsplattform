import { AuthSession } from "~/core/services/auth/auth.types";
import type { Dokument } from "~/domain/entities/dokument";
import type { Einreichung } from "~/domain/entities/einreichung";
import type { Validierungsstatus } from "~/domain/entities/validierungsstatus";
import type { Verfahren } from "~/domain/entities/verfahren";
import isKlageeinreichung from "~/domain/services/isKlageeinreichung";
import loadVerfahrenEinreichungenOverview from "./loadVerfahrenEinreichungenOverview.server";

export type { Dokument, Einreichung, Verfahren };
export type EinreichungStatus = Validierungsstatus;
export type EinreichungWithValidierungsstatusDetails = Einreichung & {
  validierungsstatusDetails: Validierungsstatus;
};

export type VerfahrenEinreichungBundle = {
  verfahren: Verfahren;
  einreichung: EinreichungWithValidierungsstatusDetails;
  dokumente: Dokument[];
  einreichungId: string;
};

export default async function loadVerfahrenEinreichungBundle(
  authSession: AuthSession,
  verfahrenId: string,
): Promise<VerfahrenEinreichungBundle> {
  const { verfahren, einreichungen } = await loadVerfahrenEinreichungenOverview(
    authSession,
    verfahrenId,
  );
  // A Verfahren can also hold Weitere Einreichungen, and the API's list order
  // isn't guaranteed — so pick the Klageeinreichung by name, not by position.
  const klageeinreichungData = einreichungen.find(({ einreichung }) =>
    isKlageeinreichung(einreichung),
  );

  if (!klageeinreichungData) {
    throw new Error("No Einreichung could be fetched");
  }

  return {
    verfahren,
    einreichung: klageeinreichungData.einreichung,
    dokumente: klageeinreichungData.dokumente,
    einreichungId: klageeinreichungData.einreichung.id,
  };
}
