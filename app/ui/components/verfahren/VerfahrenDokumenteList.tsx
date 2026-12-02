import { clsx } from "clsx";
import { partition } from "es-toolkit";
import { Form, useActionData } from "react-router";
import { useTranslations } from "~/core/translations/context";
import type { DokumentWithValidierungsstatus } from "~/domain/application/loadDokumenteWithValidierungsstatus.server";
import type { Einreichung } from "~/domain/entities/einreichung";
import canDeleteDokument from "~/domain/services/canDeleteDokument";
import type { ActionResult } from "~/routes/helpers/actionResult";
import Alert from "~/ui/components/Alert";
import Button from "~/ui/components/Button";
import Icon from "~/ui/components/Icon";
import { resolveDokumentPresentation } from "~/ui/components/verfahren/presentation/validierungPresentation";
import VerfahrenDokumentItem from "~/ui/components/verfahren/VerfahrenDokumentItem";
import VerfahrenDokumentSichtbarkeitSelect from "~/ui/components/verfahren/VerfahrenDokumentSichtbarkeitSelect";

export type { DokumentWithValidierungsstatus };

type DeleteDokumentActionData = { formType?: string; dokumentId?: string };

type VerfahrenDokumenteListProps = {
  verfahrenId: string;
  dokumente: DokumentWithValidierungsstatus[];
  einreichung: Pick<Einreichung, "id" | "name">;
  allowSchriftstueckDeletion?: boolean;
  schriftstueckLabel?: string;
  disabled?: boolean;
};

export default function VerfahrenDokumenteList({
  verfahrenId,
  dokumente,
  einreichung,
  allowSchriftstueckDeletion = false,
  schriftstueckLabel,
  disabled = false,
}: Readonly<VerfahrenDokumenteListProps>) {
  const { routes, shared } = useTranslations();
  const actionData = useActionData<ActionResult<DeleteDokumentActionData>>();

  function findDeleteDokumentError(dokumentId: string) {
    return actionData?.status === "error" &&
      actionData.data?.formType === "delete" &&
      actionData.data.dokumentId === dokumentId
      ? actionData.error
      : null;
  }

  // The XJustiz-Dokument is system-generated metadata, not a file the user
  // submitted, so it's never shown. The Schriftstück comes first.
  const [schriftstuecke, weitereDokumente] = partition(
    dokumente.filter(({ typ }) => typ !== "XJUSTIZ"),
    ({ typ }) => typ === "SCHRIFTSTUECK",
  );
  const visibleDokumente = [...schriftstuecke, ...weitereDokumente];

  const getTypLabel = ({ typ }: DokumentWithValidierungsstatus) =>
    typ === "SCHRIFTSTUECK" && schriftstueckLabel
      ? schriftstueckLabel
      : shared.dokumentType[typ];

  if (visibleDokumente.length === 0) {
    return (
      <p className="kern-body kern-mt-md m-0">Keine Dokumente vorhanden.</p>
    );
  }

  return (
    <ul
      className="kern-mt-md kern-px-none flex w-full flex-col"
      aria-label={shared.form.uploadedDokumenteListLabel}
    >
      {visibleDokumente.map((dokument) => {
        const deleteDokumentError = findDeleteDokumentError(dokument.id);
        const dokumentErgebnis = dokument.validierungsstatus.ergebnis;
        const dokumentHasValidationIssues =
          dokumentErgebnis === "ROT" || dokumentErgebnis === "GELB";

        return (
          <li
            key={dokument.id}
            className={clsx("kern-gap-sm flex w-full flex-col", {
              "kern-pb-sm": deleteDokumentError || dokumentHasValidationIssues,
            })}
          >
            <VerfahrenDokumentItem
              dokument={dokument}
              verfahrenId={verfahrenId}
              einreichungId={einreichung.id}
              typLabel={getTypLabel(dokument)}
              validierungsstatus={dokument.validierungsstatus}
              sichtbarkeit={
                <VerfahrenDokumentSichtbarkeitSelect
                  dokument={dokument}
                  einreichungId={einreichung.id}
                  disabled={disabled}
                />
              }
              deleteAction={
                canDeleteDokument(dokument, einreichung, {
                  allowSchriftstueckDeletion,
                }) ? (
                  <Form
                    method="post"
                    preventScrollReset
                    // Deleting reloads the same page, so it shouldn't add
                    // another history entry
                    replace
                    className="flex items-center"
                  >
                    <input type="hidden" name="formType" value="delete" />
                    <input
                      type="hidden"
                      name="einreichungId"
                      value={einreichung.id}
                    />
                    <input
                      type="hidden"
                      name="dokumentId"
                      value={dokument.id}
                    />
                    <Button
                      appearance="secondary"
                      className="kern-btn--x-small border-feedback-danger"
                      type="submit"
                      aria-disabled={disabled}
                      onClick={(event) => disabled && event.preventDefault()}
                    >
                      <Icon name="delete" className="bg-feedback-danger" />
                      <span className="kern-label kern-sr-only">
                        {shared.form.deleteDokument.labelForDokument.replace(
                          "{{name}}",
                          dokument.anzeigename,
                        )}
                      </span>
                    </Button>
                  </Form>
                ) : (
                  // Takes the delete button's space, keeping the alignment
                  <span
                    className="kern-btn kern-btn--secondary kern-btn--x-small invisible"
                    aria-hidden="true"
                  >
                    <Icon name="delete" />
                    <span className="kern-label kern-sr-only"></span>
                  </span>
                )
              }
            />
            {deleteDokumentError && (
              <Alert type="error" title={deleteDokumentError} />
            )}
            {dokumentHasValidationIssues && (
              <Alert
                type={dokumentErgebnis === "ROT" ? "error" : "warning"}
                title={
                  resolveDokumentPresentation(
                    dokument.validierungsstatus,
                    routes.verfahrenId.draftKlageeinreichung.summary
                      .badgeLabels,
                  ).label
                }
                message={dokument.validierungsstatus.fehler.join("\n")}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
