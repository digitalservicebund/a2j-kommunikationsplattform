// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  getTestTranslations,
  renderWithTestTranslations,
} from "~tests/utils/translationsUtil";
import InputSelect from "../InputSelect";

describe("InputSelect", () => {
  const { shared } = getTestTranslations();
  const mockOptions = [
    { value: "1", label: "Option 1" },
    { value: "2", label: "Option 2" },
    { value: "3", label: "Option 3" },
  ];
  const defaultProps = {
    label: "Test Label",
    id: "test-select",
    selectedValue: "",
    options: mockOptions,
  };

  it("renders with required props", () => {
    renderWithTestTranslations(<InputSelect {...defaultProps} />);

    expect(
      screen.getByLabelText(`Test Label ${shared.form.optionalSuffix}`),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveAttribute("name", "test-select");
  });

  it("does not render placeholder when none provided", () => {
    renderWithTestTranslations(
      <InputSelect {...defaultProps} options={mockOptions} />,
    );
    expect(
      screen.queryByRole("option", { name: shared.form.select.placeholder }),
    ).toBeNull();
  });

  it("renders placeholder when provided", () => {
    renderWithTestTranslations(
      <InputSelect {...defaultProps} placeholder="Select an option" />,
    );

    expect(
      screen.getByRole("option", { name: "Select an option" }),
    ).toBeInTheDocument();
  });

  it("renders all options", () => {
    renderWithTestTranslations(
      <InputSelect {...defaultProps} options={mockOptions} />,
    );

    mockOptions.forEach((option) => {
      expect(
        screen.getByRole("option", { name: option.label }),
      ).toBeInTheDocument();
    });
  });

  it("sets selected value", () => {
    renderWithTestTranslations(
      <InputSelect {...defaultProps} options={mockOptions} selectedValue="2" />,
    );

    const select = screen.getByRole("combobox") as HTMLSelectElement;
    expect(select.value).toBe("2");
  });

  it("calls onChange handler when selection changes", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    renderWithTestTranslations(
      <InputSelect
        {...defaultProps}
        options={mockOptions}
        onChange={handleChange}
      />,
    );

    const select = screen.getByRole("combobox");
    await user.selectOptions(select, "2");

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith(expect.any(Object));
  });

  it("applies disabled state via aria-disabled", () => {
    renderWithTestTranslations(
      <InputSelect {...defaultProps} disabled={true} />,
    );

    const select = screen.getByRole("combobox");
    expect(select).toHaveAttribute("aria-disabled", "true");
    expect(select).not.toHaveAttribute("disabled");
  });

  it("does not apply disabled state when disabled is false", () => {
    renderWithTestTranslations(
      <InputSelect {...defaultProps} disabled={false} />,
    );

    const select = screen.getByRole("combobox");
    expect(select).toHaveAttribute("aria-disabled", "false");
  });

  it("associates label with select via id", () => {
    renderWithTestTranslations(<InputSelect {...defaultProps} />);

    const select = screen.getByRole("combobox");
    const label = screen.getByText("Test Label");

    expect(select).toHaveAttribute("id", "test-select");
    expect(label).toHaveAttribute("for", "test-select");
  });

  it("links each select to its own error message", () => {
    renderWithTestTranslations(
      <>
        <InputSelect
          {...defaultProps}
          id="select-a"
          label="A"
          error="Fehler A"
          aria-describedby="select-a-error"
        />
        <InputSelect
          {...defaultProps}
          id="select-b"
          label="B"
          error="Fehler B"
          aria-describedby="select-b-error"
        />
      </>,
    );

    expect(
      screen.getByLabelText(`A ${shared.form.optionalSuffix}`),
    ).toHaveAccessibleDescription("Fehler A");
    expect(
      screen.getByLabelText(`B ${shared.form.optionalSuffix}`),
    ).toHaveAccessibleDescription("Fehler B");
  });

  it("marks a required select via aria-required only", () => {
    renderWithTestTranslations(<InputSelect {...defaultProps} required />);

    const select = screen.getByRole("combobox");
    expect(select).toHaveAttribute("aria-required", "true");
    expect(select).not.toHaveAttribute("required");
  });

  it("marks the label as optional unless required", () => {
    const { rerender } = renderWithTestTranslations(
      <InputSelect {...defaultProps} />,
    );
    expect(screen.getByText(shared.form.optionalSuffix)).toBeInTheDocument();

    rerender(<InputSelect {...defaultProps} required />);
    expect(
      screen.queryByText(shared.form.optionalSuffix),
    ).not.toBeInTheDocument();
  });

  it.each([
    [true, "true"],
    ["true", "true"],
    ["false", "false"],
  ] as const)("passes aria-required=%j on", (ariaRequired, expected) => {
    renderWithTestTranslations(
      <InputSelect {...defaultProps} aria-required={ariaRequired} />,
    );

    expect(screen.getByRole("combobox")).toHaveAttribute(
      "aria-required",
      expected,
    );
  });

  it("passes other select attributes on", async () => {
    const onBlur = vi.fn();
    renderWithTestTranslations(
      <InputSelect {...defaultProps} data-testid="select" onBlur={onBlur} />,
    );

    const select = screen.getByTestId("select");
    select.focus();
    await userEvent.tab();
    expect(onBlur).toHaveBeenCalled();
  });
});
