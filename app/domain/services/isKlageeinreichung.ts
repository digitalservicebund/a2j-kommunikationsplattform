import {
  type Einreichung,
  KLAGEEINREICHUNG_NAME,
} from "~/domain/entities/einreichung";

export default function isKlageeinreichung(
  einreichung: Pick<Einreichung, "name">,
): boolean {
  return einreichung.name === KLAGEEINREICHUNG_NAME;
}
