import { useTranslations } from "~/core/translations/context";
import Alert from "~/ui/components/Alert";
import ContentPage from "~/ui/components/ContentPage";

export default function WeitereInformationenPage() {
  const { alerts, routes } = useTranslations();
  return (
    <ContentPage title={routes.WEITERE_INFORMATIONEN_TITLE}>
      <Alert
        type="info"
        title={alerts.WORK_IN_PROGRESS_TITLE}
        message={alerts.WORK_IN_PROGRESS_MESSAGE}
      />
    </ContentPage>
  );
}
