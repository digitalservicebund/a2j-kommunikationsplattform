import { useTranslations } from "~/core/translations/context";
import Icon from "~/ui/components/Icon";

export interface UserProfileProps {
  userName: string | undefined;
}

export default function UserProfile({ userName }: UserProfileProps) {
  const t = useTranslations();
  return (
    <p className="kern-body kern-body--small kern-body--muted kern-gap-sm m-0 flex p-0">
      <Icon name="account-circle" />
      <span>
        {t.layout.userProfile.loggedInAs}{" "}
        <b data-testid="current-user-name">{userName}</b>
      </span>
    </p>
  );
}
