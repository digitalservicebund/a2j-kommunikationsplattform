import { useTranslations } from "~/core/translations/context";
import type { Verfahren } from "~/domain/entities/verfahren";
import StatusBadge from "~/ui/components/StatusBadge";
import { getVerfahrenStatusPresentation } from "~/ui/components/verfahren/presentation/statusPresentation";

type VerfahrenStatusBadgeProps = {
  status: Verfahren["status"];
  className?: string;
};

export default function VerfahrenStatusBadge({
  status,
  className,
}: Readonly<VerfahrenStatusBadgeProps>) {
  const { shared } = useTranslations();
  const { state, label, icon } = getVerfahrenStatusPresentation(
    status,
    shared.status.verfahren,
  );

  return (
    <StatusBadge
      state={state}
      icon={icon}
      label={label}
      className={className}
    />
  );
}
