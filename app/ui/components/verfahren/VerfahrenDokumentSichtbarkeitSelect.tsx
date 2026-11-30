import { useFetcher } from "react-router";
import type { Dokument } from "~/domain/entities/dokument";
import type { ActionResult } from "~/routes/helpers/actionResult";
import VerfahrenSichtbarkeitSelect from "~/ui/components/verfahren/VerfahrenSichtbarkeitSelect";

type VerfahrenDokumentSichtbarkeitSelectProps = {
  dokument: Dokument;
  einreichungId: string;
  disabled: boolean;
};

export default function VerfahrenDokumentSichtbarkeitSelect({
  dokument,
  einreichungId,
  disabled,
}: Readonly<VerfahrenDokumentSichtbarkeitSelectProps>) {
  const fetcher = useFetcher<ActionResult<{ formType: string }>>();
  const isSaving = fetcher.state !== "idle";
  const pendingSichtbarkeitAlle = fetcher.formData?.get("sichtbarkeitAlle");
  const sichtbarkeitAlle =
    typeof pendingSichtbarkeitAlle === "string"
      ? pendingSichtbarkeitAlle === "true"
      : dokument.sichtbarkeitAlle;
  const error =
    !isSaving && fetcher.data?.status === "error"
      ? fetcher.data.error
      : undefined;

  const handleChange = (nextSichtbarkeitAlle: boolean) => {
    // aria-disabled doesn't block the change itself
    if (disabled || isSaving) {
      return;
    }

    void fetcher.submit(
      {
        formType: "sichtbarkeit",
        einreichungId,
        dokumentId: dokument.id,
        sichtbarkeitAlle: String(nextSichtbarkeitAlle),
      },
      { method: "post" },
    );
  };

  return (
    <VerfahrenSichtbarkeitSelect
      id={`sichtbarkeit-${dokument.id}`}
      dokumentName={dokument.anzeigename}
      sichtbarkeitAlle={sichtbarkeitAlle}
      onChange={handleChange}
      disabled={disabled || isSaving}
      error={error}
    />
  );
}
