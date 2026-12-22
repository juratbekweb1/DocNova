import { SecurityForm } from "@/components/dashboard/settings/security-form";
import { SettingsHeader } from "@/components/dashboard/settings/settings-header";
import { getSettingsUser } from "../settings-user";

export default async function SettingsSecurityPage() {
  const user = await getSettingsUser();
  return (
    <div className="space-y-6">
      <SettingsHeader
        title={["Xavfsizlik", "Security"]}
        description={[
          "Parol va ikki bosqichli himoya.",
          "Your password and two-factor authentication.",
        ]}
      />
      <SecurityForm hasPassword={user.hasPassword} twoFactorEnabled={user.twoFactorEnabled} />
    </div>
  );
}
