import { useTranslations } from "~/core/translations/context";
import type { Einreichung } from "~/domain/entities/einreichung";
import StatusBadge from "~/ui/components/StatusBadge";
import { getEinreichungStatusPresentation } from "~/ui/components/verfahren/presentation/statusPresentation";

type VerfahrenTimelineStatusBadgeProps = {
  status: Einreichung["status"];
};

export default function VerfahrenTimelineStatusBadge({
  status,
}: Readonly<VerfahrenTimelineStatusBadgeProps>) {
  const { shared } = useTranslations();
  const { state, label, icon } = getEinreichungStatusPresentation(
    status,
    shared.status.einreichung,
  );

  return <StatusBadge state={state} icon={icon} label={label} />;
}
