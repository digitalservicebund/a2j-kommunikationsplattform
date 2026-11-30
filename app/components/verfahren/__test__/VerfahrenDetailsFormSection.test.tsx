// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { makeGericht } from "~tests/utils/factories/gericht";
import { renderWithTestTranslations } from "~tests/utils/translationsUtil";
import VerfahrenDetailsFormSection from "../VerfahrenDetailsFormSection";

const gericht = makeGericht();

describe("VerfahrenDetailsFormSection", () => {
  it("renders the verfahren detail fields with the given values", () => {
    const { getByText, getByLabelText } = renderWithTestTranslations(
      <VerfahrenDetailsFormSection
        kurzrubrum="Müller ./. Weber"
        verfahrensgegenstand="Zahlungsklage"
        selectedGericht={gericht}
      />,
    );

    expect(getByText("Verfahrensdetails")).toBeInTheDocument();
    expect(
      (getByLabelText("Rubrum - Optional") as HTMLInputElement).value,
    ).toBe("Müller ./. Weber");
    expect(
      (getByLabelText("Verfahrensgegenstand") as HTMLInputElement).value,
    ).toBe("Zahlungsklage");
  });

  it("shows the given court as the only, disabled option", () => {
    const { getByLabelText, getAllByRole } = renderWithTestTranslations(
      <VerfahrenDetailsFormSection
        kurzrubrum=""
        verfahrensgegenstand=""
        selectedGericht={gericht}
      />,
    );

    const select = getByLabelText("Empfängergericht") as HTMLSelectElement;
    expect(select.value).toBe(gericht.id);
    expect(select).toHaveAttribute("aria-disabled", "true");
    expect(getAllByRole("option")).toHaveLength(1);
  });

  it("shows field errors by field name", () => {
    const { getByText } = renderWithTestTranslations(
      <VerfahrenDetailsFormSection
        kurzrubrum=""
        verfahrensgegenstand=""
        selectedGericht={gericht}
        errors={{ subjectMatterOfTheProceedings: ["Pflichtfeld."] }}
      />,
    );

    expect(getByText("Pflichtfeld.")).toBeInTheDocument();
  });
});
