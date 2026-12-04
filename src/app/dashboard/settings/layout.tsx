import { SettingsNav } from "@/components/layout/settings-nav";

const sidebarNavItems = [
  {
    title: "Profil",
    href: "/dashboard/settings/profile",
  },
  {
    title: "Hisob",
    href: "/dashboard/settings/account",
  },
  {
    title: "Xavfsizlik va 2FA",
    href: "/dashboard/settings/security",
  },
  {
    title: "Ko‘rinish",
    href: "/dashboard/settings/appearance",
  },
  {
    title: "Til",
    href: "/dashboard/settings/language",
  },
  {
    title: "Bildirishnomalar",
    href: "/dashboard/settings/notifications",
  },
  {
    title: "Maxfiylik",
    href: "/dashboard/settings/privacy",
  },
  {
    title: "Seanslar",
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
        <h2 className="text-foreground text-3xl font-extrabold tracking-tight sm:text-4xl">
          Sozlamalar
        </h2>
        <p className="text-foreground-secondary mt-2 text-lg font-light">
          Hisob, afzalliklar va xavfsizlik sozlamalarini boshqaring.
        </p>
      </div>

      <div className="flex flex-col space-y-8 lg:flex-row lg:space-y-0 lg:space-x-12">
        <aside className="lg:w-1/4">
          <SettingsNav items={sidebarNavItems} />
        </aside>
        <div className="flex-1 lg:max-w-3xl">
          <div className="bg-surface border-border rounded-[24px] border p-6 shadow-xl sm:p-10">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
