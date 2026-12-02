import { Validierungsstatus } from "~/domain/entities/validierungsstatus";

export function makeValidierungsstatus(
  params?: Partial<Validierungsstatus>,
): Validierungsstatus {
  return {
    validierungslaufStatus: "ABGESCHLOSSEN",
    ergebnis: "GRUEN",
    fehler: [],
    ...params,
  };
}
