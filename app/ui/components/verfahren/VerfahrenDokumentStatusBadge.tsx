import { useTranslations } from "~/core/translations/context";
import type { Validierungsstatus } from "~/domain/entities/validierungsstatus";
import { isValidierungslaufRunning } from "~/domain/services/validierungslauf";
import StatusBadge from "~/ui/components/StatusBadge";
import { resolveDokumentPresentation } from "~/ui/components/verfahren/presentation/validierungPresentation";

type VerfahrenDokumentStatusBadgeProps = {
  validierungsstatus: Validierungsstatus;
};

export default function VerfahrenDokumentStatusBadge({
  validierungsstatus,
}: Readonly<VerfahrenDokumentStatusBadgeProps>) {
  const { routes } = useTranslations();
  const { state, label } = resolveDokumentPresentation(
    validierungsstatus,
    routes.verfahrenId.draftKlageeinreichung.summary.badgeLabels,
  );

  return (
    <StatusBadge
      state={state}
      label={label}
      loading={isValidierungslaufRunning(validierungsstatus)}
    />
  );
}
