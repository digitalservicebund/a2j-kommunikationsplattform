import type { Validierungsstatus } from "~/domain/entities/validierungsstatus";

export function isValidierungslaufRunning(
  validierungsstatus: Validierungsstatus,
): boolean {
  return validierungsstatus.validierungslaufStatus !== "ABGESCHLOSSEN";
}
