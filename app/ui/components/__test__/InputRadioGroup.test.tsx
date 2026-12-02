// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import InputRadioGroup from "../InputRadioGroup";

const options = [
  { value: "ANHANG", label: "Anlage" },
  { value: "SIGNATURDATEI", label: "Signaturdatei" },
] as const;

describe(InputRadioGroup, () => {
  it("renders a fieldset labeled by its legend with one radio per option", () => {
    render(
      <InputRadioGroup
        id="typ"
        name="typ"
        legend="Dokumenttyp"
        options={options}
        value="ANHANG"
        onChange={vi.fn()}
      />,
    );

    const group = screen.getByRole("group", { name: "Dokumenttyp" });
    expect(group).toHaveClass("kern-fieldset");

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveAttribute("id", "typ-ANHANG");
    expect(radios[0]).toHaveAttribute("name", "typ");
    expect(radios[0]).toHaveAttribute("value", "ANHANG");
  });

  it("checks the radio matching the value", () => {
    render(
      <InputRadioGroup
        id="typ"
        name="typ"
        legend="Dokumenttyp"
        options={options}
        value="SIGNATURDATEI"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("radio", { name: "Anlage" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "Signaturdatei" })).toBeChecked();
  });

  it("calls onChange with the selected option's value", () => {
    const handleChange = vi.fn();
    render(
      <InputRadioGroup
        id="typ"
        name="typ"
        legend="Dokumenttyp"
        options={options}
        value="ANHANG"
        onChange={handleChange}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Signaturdatei" }));

    expect(handleChange).toHaveBeenCalledExactlyOnceWith("SIGNATURDATEI");
  });

  it("marks disabled options as aria-disabled and ignores their selection", () => {
    const handleChange = vi.fn();
    render(
      <InputRadioGroup
        id="typ"
        name="typ"
        legend="Dokumenttyp"
        options={[options[0], { ...options[1], disabled: true }]}
        value="ANHANG"
        onChange={handleChange}
      />,
    );

    const disabledRadio = screen.getByRole("radio", { name: "Signaturdatei" });
    expect(disabledRadio).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(disabledRadio);

    expect(handleChange).not.toHaveBeenCalled();
    expect(disabledRadio).not.toBeChecked();
  });
});
