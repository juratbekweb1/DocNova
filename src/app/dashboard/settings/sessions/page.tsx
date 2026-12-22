import { SessionsForm } from "@/components/dashboard/settings/sessions-form";
import { SettingsHeader } from "@/components/dashboard/settings/settings-header";

export default function SettingsSessionsPage() {
  return (
    <div className="space-y-6">
      <SettingsHeader
        title={["Qurilmalar", "Devices"]}
        description={[
          "Hisobingiz ochiq qolgan qurilmalardan chiqing.",
          "Sign out of devices where your account is still open.",
        ]}
      />
      <SessionsForm />
    </div>
  );
}
