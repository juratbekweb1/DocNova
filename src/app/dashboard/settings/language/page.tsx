import { LanguageForm } from "@/components/dashboard/settings/language-form";
import { SettingsHeader } from "@/components/dashboard/settings/settings-header";

export default function SettingsLanguagePage() {
  return (
    <div className="space-y-6">
      <SettingsHeader
        title={["Til", "Language"]}
        description={["Sayt tilini tanlang.", "Choose the language of the site."]}
      />
      <LanguageForm />
    </div>
  );
}
