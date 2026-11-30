import { useTranslations } from "~/core/translations/context";
import InputText from "~/ui/components/InputText";
import VerfahrenGerichteSelect, {
  type GerichtSelectItem,
} from "~/ui/components/verfahren/VerfahrenGerichteSelect";
import FieldsetCard from "../FieldsetCard";

type VerfahrenDetailsFormSectionProps = {
  kurzrubrum: string;
  verfahrensgegenstand: string;
  selectedGericht: GerichtSelectItem | null;
  errors?: Record<string, string[]>;
};

export default function VerfahrenDetailsFormSection({
  kurzrubrum,
  verfahrensgegenstand,
  selectedGericht,
  errors,
}: Readonly<VerfahrenDetailsFormSectionProps>) {
  const { routes, shared } = useTranslations();

  return (
    <FieldsetCard
      title={routes.verfahrenNeu.verfahrendetails.subline}
      TitleComponent="h2"
    >
      <VerfahrenGerichteSelect
        id="claim-court"
        label={shared.form.labels.empfaengergericht}
        gerichte={selectedGericht ? [selectedGericht] : []}
        initialSelectedValue={selectedGericht?.id ?? ""}
        required
        disabled
      />
      <InputText
        label={shared.form.labels.rubrum}
        id="claim-rubrum"
        name="claimRubrum"
        defaultValue={kurzrubrum}
        errors={errors}
      />
      <InputText
        label={shared.form.labels.subjectMatterOfTheProceedings}
        id="subject-matter-of-the-proceedings"
        name="subjectMatterOfTheProceedings"
        required
        defaultValue={verfahrensgegenstand}
        errors={errors}
      />
    </FieldsetCard>
  );
}
