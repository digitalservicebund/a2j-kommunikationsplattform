import { ReactNode } from "react";
import { Link } from "react-router";
import { useTranslations } from "~/core/translations/context";
import { IconName } from "~/ui/components/Icon";
import VerfahrenTimelineStep from "~/ui/components/verfahren/VerfahrenTimelineStep";

export type VerfahrenTimelineStepCardProps = {
  timelineLabel: string;
  title: string;
  body: ReactNode;
  editTo?: string;
  editLabel?: string;
  showConnector?: boolean;
  icon?: IconName;
};

export default function VerfahrenTimelineStepCard({
  timelineLabel,
  title,
  body,
  editTo,
  editLabel,
  showConnector = true,
  icon = "check",
}: Readonly<VerfahrenTimelineStepCardProps>) {
  const translations = useTranslations();

  return (
    <VerfahrenTimelineStep
      timelineLabel={timelineLabel}
      icon={icon}
      showConnector={showConnector}
    >
      <div className="kern-card kern-card--small">
        <div className="kern-card__container">
          <header className="kern-card__header">
            <h2 className="kern-title">{title}</h2>
          </header>
          <div className="kern-card__body">
            <div className="flex w-full flex-row items-center justify-between">
              <p className="kern-body">{body}</p>
              {editTo && (
                <Link to={editTo} className="kern-btn kern-btn--tertiary">
                  <span className="kern-label">
                    {editLabel ?? translations.shared.form.labels.edit}
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </VerfahrenTimelineStep>
  );
}
