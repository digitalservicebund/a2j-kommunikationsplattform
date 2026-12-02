import { Link } from "react-router";
import { useTranslations } from "~/core/translations/context";
import { PageMetadata } from "~/ui/components/PageMetadata";

export default function ErrorPage() {
  const { shared, errorMessages } = useTranslations();

  return (
    <>
      <PageMetadata />

      <h1 className="kern-heading-display">
        {errorMessages.TRY_LATER_MESSAGE}
      </h1>

      <Link to="/" className="kern-btn kern-btn--primary">
        <span className="kern-label">{shared.TO_START_PAGE_LABEL}</span>
      </Link>
    </>
  );
}
