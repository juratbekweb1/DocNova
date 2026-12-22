import { AppearanceForm } from "@/components/dashboard/settings/appearance-form";
import { SettingsHeader } from "@/components/dashboard/settings/settings-header";

export default function SettingsAppearancePage() {
  return (
    <div className="space-y-6">
      <SettingsHeader
        title={["Ko‘rinish", "Appearance"]}
        description={["Sayt qanday ko‘rinishini tanlang.", "Choose how the site looks."]}
      />
      <AppearanceForm />
    </div>
  );
}
