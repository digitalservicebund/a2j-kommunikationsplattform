import type { Einreichung } from "~/domain/entities/einreichung/einreichung.entity";
import { isEinreichungDraft } from "~/domain/services/findEinreichungDraft";
import isKlageeinreichung from "~/domain/services/isKlageeinreichung";

// Only a draft Weitere Einreichung can be deleted on its own: the
// Klageeinreichung goes away together with its Verfahren instead.
export default function canDeleteEinreichung(
  einreichung: Pick<Einreichung, "name" | "status">,
): boolean {
  return !isKlageeinreichung(einreichung) && isEinreichungDraft(einreichung);
}
