import { TelegramLoginCard } from "./telegram-login-card";

export default async function TelegramLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  // Read here, not with useSearchParams: that needs a Suspense boundary, which the browser
  // wakes up only on the first click, and that click is lost.
  const { token } = await searchParams;

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center px-4 py-12">
      <div className="relative z-10 w-full max-w-md">
        <TelegramLoginCard token={typeof token === "string" ? token : null} />
      </div>
    </div>
  );
}
