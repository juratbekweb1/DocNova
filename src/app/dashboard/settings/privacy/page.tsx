import { PrivacyForm } from "@/components/dashboard/settings/privacy-form";
import { SettingsHeader } from "@/components/dashboard/settings/settings-header";

export default function SettingsPrivacyPage() {
  return (
    <div className="space-y-6">
      <SettingsHeader
        title={["Ma’lumotlarim", "My data"]}
        description={[
          "Saytda saqlangan ma’lumotlaringizni yuklab oling.",
          "Download the data stored for you.",
        ]}
      />
      <PrivacyForm />
    </div>
  );
}
