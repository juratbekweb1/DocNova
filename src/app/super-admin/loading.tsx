/** Skeleton for the first load; shapes match the dashboard so nothing jumps when data arrives. */
export default function SuperAdminLoading() {
  const block = "animate-pulse rounded-2xl border border-white/5 bg-slate-800/40";
  return (
    <div className="min-h-screen bg-[#070b18] px-4 py-6 sm:px-6 lg:px-8 lg:pl-[17rem]">
      <div className="mb-6 h-14 w-64 animate-pulse rounded-xl bg-slate-800/40" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={`${block} h-28`} />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={`${block} h-72`} />
        ))}
      </div>
      <span className="sr-only" role="status">
        Yuklanmoqda…
      </span>
    </div>
  );
}
