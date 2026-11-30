import { useTranslations } from "~/core/translations/context";
import Button from "~/ui/components/Button";
import InputText from "~/ui/components/InputText";

export interface SearchProps {
  handleSearch: (event: React.SubmitEvent<HTMLFormElement>) => void;
  disabled: boolean;
  defaultValue: string;
  id: string;
}
export default function Search({
  handleSearch,
  disabled: shouldDisableInputs,
  defaultValue,
  id,
}: Readonly<SearchProps>) {
  const { shared, buttons } = useTranslations();
  return (
    <search>
      <form onSubmit={handleSearch}>
        <div className="flex items-start justify-between space-x-(--kern-metric-space-x-large)">
          {/* using type text as there is no search input in KERN yet*/}
          <InputText
            onFocus={(e) => e.currentTarget.select()} // Select all text on focus - useful for quick replacement
            label={shared.SEARCH_LABEL}
            placeholder={shared.form.search.placeholder}
            id={id}
            defaultValue={defaultValue}
            className="grow"
            disabled={shouldDisableInputs}
          />
          <Button
            appearance="primary"
            type="submit"
            className="h-max flex-none self-end"
            disabled={shouldDisableInputs}
            label={buttons.SEARCH_BUTTON}
            icon="search"
          />
        </div>
      </form>
    </search>
  );
}
