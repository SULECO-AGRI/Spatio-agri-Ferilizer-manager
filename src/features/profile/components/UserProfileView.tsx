import { Button, DetailList, PageHeader, Panel } from "@/components/common";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { formatDate } from "@/utils";

export function UserProfileView() {
  const { user, logout } = useAuth();
  const { dict } = useLanguage();
  const t = useText();
  const createdAt = user?.createdAt ?? user?.profile?.createdAt;

  return (
    <div className="space-y-6 max-w-xl">
      <PageHeader title={dict.admin.tabs.profile} />
      <Panel title={[user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email}>
        <DetailList
          items={[
            [t("Email", "විද්‍යුත් තැපෑල"), user?.email],
            [t("Phone", "දුරකථනය"), user?.mobile],
            [t("Role", "කාර්යභාරය"), user?.role],
            [t("Department", "අංශය"), user?.profile?.department],
            [t("Member since", "එක් වූ දිනය"), createdAt && formatDate(createdAt)],
          ]}
        />
      </Panel>
      <Button onClick={() => logout("manual")}>{t("Sign out", "පිටවන්න")}</Button>
    </div>
  );
}

export default UserProfileView;
