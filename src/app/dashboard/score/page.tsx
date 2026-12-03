import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-options";
import { redirect } from "next/navigation";
import { ArrowUpCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function ScorePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  // Example placeholder for the UI
  const overallScore = 87;
  const categories = [
    { name: "ATS Compatibility", score: 94 },
    { name: "Content Quality", score: 88 },
    { name: "Keywords", score: 82 },
    { name: "Experience", score: 90 },
    { name: "Formatting", score: 96 },
  ];

  return (
    <div className="mx-auto max-w-5xl flex-1 space-y-8 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Resume Score</h2>
          <p className="text-foreground-secondary mt-1">
            Analyze your resume against industry standards and ATS algorithms.
          </p>
        </div>
        <Button className="bg-primary text-primary-foreground">Analyze New Document</Button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
        <Card className="premium-card flex flex-col items-center justify-center p-8 text-center">
          <div className="relative mb-6 h-48 w-48">
            <svg className="h-full w-full" viewBox="0 0 100 100">
              <circle
                className="text-muted stroke-current"
                strokeWidth="8"
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
              />
              <circle
                className="stroke-current text-amber-500"
                strokeWidth="8"
                strokeLinecap="round"
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                strokeDasharray="251.2"
                strokeDashoffset={251.2 - (251.2 * overallScore) / 100}
                transform="rotate(-90 50 50)"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-foreground text-5xl font-bold">{overallScore}</span>
              <span className="text-foreground-secondary text-sm font-medium">/ 100</span>
            </div>
          </div>
          <h3 className="text-xl font-bold">Good Score</h3>
          <p className="text-foreground-secondary mt-2 text-sm">
            Your resume is in the top 20% of applicants, but there&apos;s room for improvement in
            keywords.
          </p>
          <Button className="mt-6 w-full gap-2">
            <ArrowUpCircle className="h-4 w-4" /> Improve with AI
          </Button>
        </Card>

        <div className="col-span-1 space-y-6 md:col-span-2">
          <Card className="premium-card flex h-full flex-col justify-between p-6">
            <h3 className="mb-6 text-lg font-semibold">Detailed Breakdown</h3>
            <div className="space-y-6">
              {categories.map((cat, i) => (
                <div key={i}>
                  <div className="mb-2 flex justify-between text-sm font-medium">
                    <span>{cat.name}</span>
                    <span
                      className={
                        cat.score >= 90
                          ? "text-emerald-500"
                          : cat.score >= 80
                            ? "text-amber-500"
                            : "text-red-500"
                      }
                    >
                      {cat.score}
                    </span>
                  </div>
                  <Progress value={cat.score} className="h-2" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
