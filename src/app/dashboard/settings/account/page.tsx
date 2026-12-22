import { AccountForm } from "@/components/dashboard/settings/account-form";
import { SettingsHeader } from "@/components/dashboard/settings/settings-header";
import { getSettingsUser } from "../settings-user";

export default async function SettingsAccountPage() {
  const user = await getSettingsUser();
  return (
    <div className="space-y-6">
      <SettingsHeader
        title={["Hisob", "Account"]}
        description={[
          "Email manzilingiz va hisobni yopish.",
          "Your email address and closing the account.",
        ]}
      />
      <AccountForm email={user.email ?? ""} hasPassword={user.hasPassword} />
    </div>
  );
}
