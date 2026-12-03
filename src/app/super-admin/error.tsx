"use client";

import { useEffect } from "react";

export default function SuperAdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("[SUPER_ADMIN_PAGE_ERROR]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070b18] px-4">
      <div className="max-w-md rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-center backdrop-blur-md">
        <h1 className="text-lg font-semibold text-slate-50">Sahifa yuklanmadi</h1>
        <p className="mt-2 text-sm text-slate-400">
          Server xatosi yuz berdi. Xato logga yozildi; qayta urinib ko&apos;ring.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-5 rounded-lg bg-blue-500/20 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-blue-500/30"
        >
          Qayta urinish
        </button>
      </div>
    </div>
  );
}
