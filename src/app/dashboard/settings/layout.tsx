import { SettingsNav } from "@/components/layout/settings-nav";

const sidebarNavItems = [
  {
    title: "Profile",
    href: "/dashboard/settings/profile",
  },
  {
    title: "Account",
    href: "/dashboard/settings/account",
  },
  {
    title: "Security & 2FA",
    href: "/dashboard/settings/security",
  },
  {
    title: "Appearance",
    href: "/dashboard/settings/appearance",
  },
  {
    title: "Language",
    href: "/dashboard/settings/language",
  },
  {
    title: "Notifications",
    href: "/dashboard/settings/notifications",
  },
  {
    title: "Privacy",
    href: "/dashboard/settings/privacy",
  },
  {
    title: "Sessions",
    href: "/dashboard/settings/sessions",
  },
];

interface SettingsLayoutProps {
  children: React.ReactNode;
}

export default function SettingsLayout({ children }: SettingsLayoutProps) {
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 p-6 md:p-8 lg:p-12">
      <div className="mb-10 space-y-0.5">
        <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Settings</h2>
        <p className="mt-2 text-lg font-light text-slate-400">
          Manage your account settings, preferences, and security.
        </p>
      </div>

      <div className="flex flex-col space-y-8 lg:flex-row lg:space-y-0 lg:space-x-12">
        <aside className="lg:w-1/4">
          <SettingsNav items={sidebarNavItems} />
        </aside>
        <div className="flex-1 lg:max-w-3xl">
          <div className="bg-surface rounded-[24px] border border-white/5 p-6 shadow-xl sm:p-10">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
