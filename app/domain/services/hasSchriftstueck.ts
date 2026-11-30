import type { DokumentType } from "~/domain/entities/dokument";

// Every Einreichung needs its Schriftstück before it can be submitted
export default function hasSchriftstueck(
  dokumente: readonly { typ: DokumentType | null }[],
): boolean {
  return dokumente.some(({ typ }) => typ === "SCHRIFTSTUECK");
}
