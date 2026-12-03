"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Home, LayoutDashboard, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const { status } = useSession();
  const router = useRouter();

  return (
    <div className="bg-background flex min-h-[80vh] w-full flex-col items-center justify-center px-4 text-center">
      <div className="bg-primary/10 mb-6 rounded-full p-6">
        <h1 className="text-primary text-6xl font-extrabold sm:text-7xl">404</h1>
      </div>
      <h2 className="text-foreground mb-3 text-2xl font-bold sm:text-3xl">Sahifa topilmadi</h2>
      <p className="text-foreground-secondary mb-8 max-w-md text-sm sm:text-base">
        Siz qidirayotgan sahifa mavjud emas, ko&apos;chirilgan yoki manzili o&apos;zgargan
        bo&apos;lishi mumkin.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {status === "authenticated" && (
          <Link href="/dashboard">
            <button className="bg-primary text-primary-foreground flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
              <LayoutDashboard className="h-4 w-4" />
              Boshqaruv paneli
            </button>
          </Link>
        )}
        <Link href="/">
          <button className="border-border bg-surface text-foreground hover:bg-surface-elevated flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold shadow-sm transition-all">
            <Home className="text-primary h-4 w-4" />
            Bosh sahifa
          </button>
        </Link>
        <button
          onClick={() => router.back()}
          className="border-border text-foreground-secondary hover:text-foreground flex items-center gap-2 rounded-xl border bg-transparent px-5 py-2.5 text-sm font-medium"
        >
          <ArrowLeft className="h-4 w-4" />
          Orqaga
        </button>
      </div>
    </div>
  );
}
