import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-options";
import { redirect } from "next/navigation";
import { Briefcase, Search, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function JobMatchPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-6xl flex-1 space-y-6 p-8 pt-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Job Match</h2>
        <p className="text-foreground-secondary mt-1">
          Compare your resume against a job description to find missing keywords and tailor your
          application.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Card className="premium-card flex h-full flex-col p-6">
          <div className="mb-4 flex items-center gap-2">
            <Briefcase className="text-primary h-5 w-5" />
            <h3 className="text-lg font-semibold">Job Description</h3>
          </div>
          <p className="text-foreground-secondary mb-4 text-sm">
            Paste the job description you are applying for to analyze your resume&apos;s
            compatibility.
          </p>
          <textarea
            className="border-input bg-background placeholder:text-foreground-secondary focus-visible:ring-ring min-h-[300px] w-full flex-1 resize-none rounded-md border px-3 py-2 text-sm shadow-sm focus-visible:ring-1 focus-visible:outline-none"
            placeholder="Paste job description here..."
          />
          <div className="mt-6 flex justify-end">
            <Button className="bg-primary w-full sm:w-auto">
              <Search className="mr-2 h-4 w-4" /> Analyze Match
            </Button>
          </div>
        </Card>

        <Card className="premium-card bg-surface-muted/30 flex flex-col items-center justify-center border-dashed p-6 text-center">
          <div className="bg-primary/10 text-primary mb-4 flex h-16 w-16 items-center justify-center rounded-full">
            <Sparkles className="h-8 w-8" />
          </div>
          <h3 className="mb-2 text-xl font-semibold">Ready to Analyze</h3>
          <p className="text-foreground-secondary mb-6 max-w-sm text-sm">
            We&apos;ll compare your latest resume against the job description to calculate your
            match score and find missing keywords.
          </p>
          <div className="grid w-full max-w-xs grid-cols-2 gap-4 text-left">
            <div className="bg-surface rounded-lg border p-3 shadow-sm">
              <span className="text-foreground-secondary block text-xs">Resume Selected</span>
              <span className="truncate text-sm font-medium">Senior Designer</span>
            </div>
            <div className="bg-surface rounded-lg border p-3 shadow-sm">
              <span className="text-foreground-secondary block text-xs">Target Role</span>
              <span className="text-foreground-secondary text-sm font-medium italic">Pending</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
