import { Form } from "react-router";
import { useTranslations } from "~/core/translations/context";
import hasSchriftstueck from "~/domain/services/hasSchriftstueck";
import { isValidierungslaufRunning } from "~/domain/services/validierungslauf";
import Alert from "~/ui/components/Alert";
import Button from "~/ui/components/Button";
import type { EinreichungDetails } from "~/ui/components/verfahren/VerfahrenDraftKlageeinreichungSection";
import VerfahrenEinreichungDokumente from "~/ui/components/verfahren/VerfahrenEinreichungDokumente";
import { useEinreichungSubmission } from "~/ui/hooks/useEinreichungSubmission";

type VerfahrenWeitereEinreichungDokumenteStepProps = {
  verfahrenId: string;
  draftWeitereEinreichung: EinreichungDetails | null;
};

export default function VerfahrenWeitereEinreichungDokumenteStep({
  verfahrenId,
  draftWeitereEinreichung,
}: Readonly<VerfahrenWeitereEinreichungDokumenteStepProps>) {
  const { routes, shared } = useTranslations();
  const labels = routes.verfahrenId.weitereEinreichung;
  const isDisabled = draftWeitereEinreichung === null;
  const einreichungId = draftWeitereEinreichung?.einreichung.id ?? "";
  const dokumente = draftWeitereEinreichung?.dokumente ?? [];

  const isValidating = dokumente.some((dokument) =>
    isValidierungslaufRunning(dokument.validierungsstatus),
  );

  const { formRef, isSubmitting, error, handleSubmit } =
    useEinreichungSubmission({
      isValidating,
      isBelegPending: false,
    });

  return (
    <div
      className={`kern-gap-md flex w-full flex-col ${isDisabled ? "opacity-50" : ""}`}
    >
      <VerfahrenEinreichungDokumente
        verfahrenId={verfahrenId}
        einreichung={draftWeitereEinreichung?.einreichung}
        dokumente={dokumente}
        disabled={isDisabled}
      />

      {error && (
        <Alert type="error" title={shared.form.errors.einreichungFailed} />
      )}

      <Form
        ref={formRef}
        method="post"
        preventScrollReset
        onSubmit={handleSubmit}
        className="flex justify-end"
      >
        <input type="hidden" name="formType" value="einreichen" />
        <input type="hidden" name="einreichungId" value={einreichungId} />
        <Button
          appearance="primary"
          type="submit"
          disabled={
            isDisabled ||
            isSubmitting === "submitting" ||
            isValidating ||
            !hasSchriftstueck(dokumente)
          }
          label={labels.submit}
        />
      </Form>
    </div>
  );
}
