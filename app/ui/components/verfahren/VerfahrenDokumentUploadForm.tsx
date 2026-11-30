import { useState } from "react";
import { Form, useActionData, useNavigation } from "react-router";
import { useTranslations } from "~/core/translations/context";
import type { UploadDokumentType } from "~/domain/entities/dokument";
import {
  SCHRIFTSTUECK_EXTENSIONS,
  SCHRIFTSTUECK_MIME_TYPES,
} from "~/domain/services/isSchriftstueckDatei";
import {
  SIGNATURDATEI_EXTENSIONS,
  SIGNATURDATEI_MIME_TYPES,
} from "~/domain/services/isSignaturdatei";
import type { ActionResult } from "~/routes/helpers/actionResult";
import Alert from "~/ui/components/Alert";
import Button from "~/ui/components/Button";
import InputFile from "~/ui/components/InputFile";
import InputRadioGroup from "~/ui/components/InputRadioGroup";

type UploadActionData = { formType?: string; typ?: string };

const DOKUMENT_TYPES: readonly UploadDokumentType[] = [
  "SCHRIFTSTUECK",
  "ANHANG",
];

const ACCEPTED_SCHRIFTSTUECK_TYPES = [
  ...SCHRIFTSTUECK_EXTENSIONS,
  ...SCHRIFTSTUECK_MIME_TYPES,
].join(",");

const ACCEPTED_SIGNATURDATEI_TYPES = [
  ...SIGNATURDATEI_EXTENSIONS,
  ...SIGNATURDATEI_MIME_TYPES,
].join(",");

export type VerfahrenDokumentUploadFormProps = {
  einreichungId: string | undefined;
  hasSchriftstueck: boolean;
  schriftstueckLabel?: string;
  disabled: boolean;
};

export default function VerfahrenDokumentUploadForm({
  einreichungId,
  hasSchriftstueck,
  schriftstueckLabel,
  disabled,
}: Readonly<VerfahrenDokumentUploadFormProps>) {
  const t = useTranslations();

  const labels = t.shared.form.dokumentUpload;
  const [typ, setTyp] = useState<UploadDokumentType>(
    hasSchriftstueck ? "ANHANG" : "SCHRIFTSTUECK",
  );

  const actionData = useActionData<ActionResult<UploadActionData>>();
  const isUploadResult = actionData?.data?.formType === "upload";
  const uploadError =
    isUploadResult && actionData.status === "error"
      ? actionData.error
      : undefined;
  const fieldErrors =
    isUploadResult && actionData.status === "invalid"
      ? actionData.fieldErrors
      : undefined;
  const showSignaturdateiError = Boolean(fieldErrors?.signaturdatei);
  const showFileError =
    Boolean(fieldErrors?.file) ||
    (fieldErrors !== undefined && !showSignaturdateiError);

  const navigation = useNavigation();
  const isUploading =
    navigation.state !== "idle" &&
    navigation.formData?.get("formType") === "upload";

  const isSchriftstueck = typ === "SCHRIFTSTUECK";

  const isTypUnavailable = (option: UploadDokumentType) =>
    option === "SCHRIFTSTUECK" && hasSchriftstueck;

  const typOptions = DOKUMENT_TYPES.map((option) => {
    const label =
      option === "SCHRIFTSTUECK" && schriftstueckLabel
        ? schriftstueckLabel
        : t.shared.dokumentType[option];

    return {
      value: option,
      label: isTypUnavailable(option)
        ? `${label} ${labels.alreadyUploaded}`
        : label,
      disabled: disabled || isTypUnavailable(option),
    };
  });

  return (
    <Form
      method="post"
      encType="multipart/form-data"
      preventScrollReset
      // After the first upload has created the Verfahren, going back must
      // not return to the page that would create another one
      replace
      className="kern-gap-md flex flex-col"
    >
      <input type="hidden" name="formType" value="upload" />
      {einreichungId && (
        <input type="hidden" name="einreichungId" value={einreichungId} />
      )}

      <InputRadioGroup
        id="dokument-typ"
        name="typ"
        legend={labels.typLegend}
        options={typOptions}
        value={typ}
        onChange={setTyp}
      />

      <InputFile
        // Key type would clear selection after type change
        key={`file-${typ}`}
        id="dokument-upload-file"
        name="file"
        label={t.shared.form.uploadDokument.label}
        required
        hint={isSchriftstueck ? labels.hint : labels.anhangHint}
        accept={isSchriftstueck ? ACCEPTED_SCHRIFTSTUECK_TYPES : undefined}
        error={showFileError ? t.shared.form.uploadDokument.error : undefined}
        aria-disabled={disabled}
        onClick={(event) => disabled && event.preventDefault()}
      />

      <InputFile
        key={`signaturdatei-${typ}`}
        id="dokument-upload-signaturdatei"
        name="signaturdatei"
        label={labels.signaturdatei.label}
        hint={labels.signaturdatei.hint}
        accept={ACCEPTED_SIGNATURDATEI_TYPES}
        error={showSignaturdateiError ? labels.signaturdatei.error : undefined}
        aria-disabled={disabled}
        onClick={(event) => disabled && event.preventDefault()}
      />

      {uploadError && <Alert type="error" title={uploadError} />}

      <div className="flex justify-end">
        <Button
          appearance="secondary"
          type="submit"
          aria-disabled={disabled}
          onClick={(event) => disabled && event.preventDefault()}
          label={isUploading ? labels.submitting : labels.submit}
        />
      </div>
    </Form>
  );
}
