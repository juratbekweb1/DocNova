import { ProfileForm } from "@/components/dashboard/settings/profile-form";
import { SettingsHeader } from "@/components/dashboard/settings/settings-header";
import { TelegramIntegration } from "@/components/dashboard/settings/telegram-integration";
import { getSettingsUser } from "../settings-user";

export default async function SettingsProfilePage() {
  const user = await getSettingsUser();

  return (
    <div className="space-y-6">
      <SettingsHeader
        title={["Profil", "Profile"]}
        description={["Ismingiz, rasmingiz va Telegram.", "Your name, picture and Telegram."]}
      />
      <div className="bg-surface rounded-xl border p-6 shadow-sm">
        <ProfileForm
          initial={{
            name: user.name ?? "",
            username: user.username ?? "",
            bio: user.bio ?? "",
            country: user.country ?? "",
          }}
        />
      </div>

      <div className="bg-surface mt-6 rounded-xl border p-6 shadow-sm">
        <TelegramIntegration
          isLinked={user.isTelegramLinked}
          telegramUsername={user.telegramUsername}
        />
      </div>
    </div>
  );
}
