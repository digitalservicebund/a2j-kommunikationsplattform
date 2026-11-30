import type { Validierungsstatus } from "~/domain/entities/validierungsstatus/validierungsstatus.entity";

export function isValidierungslaufRunning(
  validierungsstatus: Validierungsstatus,
): boolean {
  return validierungsstatus.validierungslaufStatus !== "ABGESCHLOSSEN";
}
