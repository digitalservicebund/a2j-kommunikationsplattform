import { clsx } from "clsx";
import InputRadio from "./InputRadio";

export interface InputRadioGroupOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface InputRadioGroupProps<T extends string> {
  /** Prefix for the radio ids, which are derived as `${id}-${value}` */
  id: string;
  name: string;
  legend: string;
  options: readonly InputRadioGroupOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export default function InputRadioGroup<T extends string>({
  id,
  name,
  legend,
  options,
  value,
  onChange,
  className,
}: Readonly<InputRadioGroupProps<T>>) {
  return (
    <fieldset className={clsx("kern-fieldset", className)}>
      <legend className="kern-label">{legend}</legend>
      <div className="kern-fieldset__body kern-fieldset__body--horizontal">
        {options.map((option) => (
          <InputRadio
            key={option.value}
            id={`${id}-${option.value}`}
            name={name}
            value={option.value}
            label={option.label}
            checked={value === option.value}
            // aria-disabled doesn't block the selection itself
            onChange={() => !option.disabled && onChange(option.value)}
            aria-disabled={option.disabled}
          />
        ))}
      </div>
    </fieldset>
  );
}
