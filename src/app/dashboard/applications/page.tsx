import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-options";
import { redirect } from "next/navigation";
import { Briefcase, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

export default async function ApplicationsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const columns = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

  return (
    <div className="flex h-full flex-1 flex-col space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Application Tracker</h2>
          <p className="text-foreground-secondary mt-1">
            Track your job applications and interview progress.
          </p>
        </div>
        <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="mr-2 h-4 w-4" /> Add Application
        </Button>
      </div>

      <div className="flex flex-1 gap-6 overflow-x-auto pb-4">
        {columns.map((col) => (
          <div key={col} className="flex w-80 shrink-0 flex-col">
            <div className="mb-3 flex items-center justify-between px-1">
              <h3 className="text-foreground-secondary text-sm font-semibold tracking-wider uppercase">
                {col}
              </h3>
              <span className="bg-muted text-foreground-secondary rounded-full px-2 py-0.5 text-xs font-medium">
                0
              </span>
            </div>

            <div className="bg-surface-muted/50 border-border/50 flex min-h-[200px] flex-1 flex-col gap-3 rounded-xl border p-3">
              {col === "Applied" && (
                <div className="bg-surface cursor-grab rounded-lg border p-4 shadow-sm transition-shadow hover:shadow-md">
                  <h4 className="text-foreground font-semibold">Senior Frontend Engineer</h4>
                  <p className="text-primary mb-3 text-sm">Vercel</p>

                  <div className="text-foreground-secondary flex items-center gap-2 text-xs">
                    <Briefcase className="h-3 w-3" />
                    <span>Applied 2 days ago</span>
                  </div>
                  <div className="border-border/50 mt-3 flex items-center justify-between border-t pt-3">
                    <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-600">
                      Senior Engineer Resume
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
