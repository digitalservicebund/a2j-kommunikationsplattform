import { ChangeEvent, SyntheticEvent } from "react";
import InputSelect from "~/components/InputSelect";
import Search from "~/components/Search";
import { sortOptions } from "~/components/verfahren/presentation/sortOptions";
import type { CodeWert } from "~/domain/entities/codelisten/codeWert.entity";
import { useTranslations } from "~/services/translations/context";

type VerfahrenFilterBarProps = {
  gerichte: CodeWert[];
  isInputDisabled: boolean;
  searchDefaultValue: string;
  onSearch: (event: SyntheticEvent<HTMLFormElement>) => void;
  gerichtValue: string;
  onGerichtChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  sortValue: string;
  onSortChange: (event: ChangeEvent<HTMLSelectElement>) => void;
};

export default function VerfahrenFilterBar({
  gerichte,
  isInputDisabled,
  searchDefaultValue,
  onSearch,
  gerichtValue,
  onGerichtChange,
  sortValue,
  onSortChange,
}: Readonly<VerfahrenFilterBarProps>) {
  const { shared } = useTranslations();

  const gerichteOptions = gerichte.map((g) => ({
    value: g.id,
    label: g.wert || "",
  }));

  return (
    <div className="kern-pt-lg sticky top-0 z-40 flex flex-col space-y-(--kern-metric-space-large) bg-(--kern-color-layout-background-default)">
      <div className="kern-gap-xl grid grid-cols-1 items-start lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Search
            handleSearch={onSearch}
            disabled={isInputDisabled}
            defaultValue={searchDefaultValue}
            id="suchbegriff"
          />
        </div>
        <InputSelect
          label={shared.COURT_LABEL}
          id="gericht"
          placeholder={shared.SHOW_ALL_LABEL}
          options={gerichteOptions}
          onChange={onGerichtChange}
          disabled={isInputDisabled}
          selectedValue={gerichtValue}
        />
        <InputSelect
          label={shared.SORT_LABEL}
          id="sort"
          required
          options={sortOptions}
          onChange={onSortChange}
          disabled={isInputDisabled}
          selectedValue={sortValue}
        />
      </div>
      <hr
        className="kern-divider w-full border-(--kern-color-layout-border)"
        aria-hidden="true"
      />
    </div>
  );
}
