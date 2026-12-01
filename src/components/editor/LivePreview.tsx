import { FullDocument } from "@/hooks/useDocumentEditor";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";

interface SectionContent {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  text?: string;
  items?: Array<{
    title?: string;
    subtitle?: string;
    date?: string;
    description?: string;
  }>;
}

export function LivePreview({ document }: { document: FullDocument }) {
  const getSectionContent = (type: string) => {
    return (
      (document.sections.find((s) => s.type === type)?.content as unknown as SectionContent) || {}
    );
  };

  const personalInfo = getSectionContent("PERSONAL_INFO");
  const summary = getSectionContent("SUMMARY");
  const experience = getSectionContent("EXPERIENCE");
  const education = getSectionContent("EDUCATION");
  const skills = getSectionContent("SKILLS") as SectionContent & { items?: string[] };

  return (
    <div className="flex h-full flex-col">
      <div className="bg-surface/80 flex items-center justify-between border-b border-white/10 px-4 py-3">
        <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
          Live Preview
        </span>
        <div className="flex items-center gap-2 text-slate-400">
          <button className="rounded p-1 hover:bg-slate-800 hover:text-white">
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="text-xs">100%</span>
          <button className="rounded p-1 hover:bg-slate-800 hover:text-white">
            <ZoomIn className="h-4 w-4" />
          </button>
          <div className="mx-1 h-4 w-px bg-white/10"></div>
          <button className="rounded p-1 hover:bg-slate-800 hover:text-white">
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="bg-background no-scrollbar relative flex flex-1 items-start justify-center overflow-auto p-4">
        <div className="pointer-events-none absolute inset-0 bg-[url(/grid.svg)] opacity-[0.05]" />

        <div className="relative z-10 origin-top scale-[0.45] transition-transform xl:scale-[0.5]">
          {/* A4 Paper Container */}
          <div
            className="flex shrink-0 flex-col rounded-sm border border-slate-200 bg-white text-black"
            style={{
              width: "210mm",
              minHeight: "297mm",
              padding: "20mm 20mm",
            }}
          >
            {/* Header */}
            {(personalInfo.name ||
              personalInfo.email ||
              personalInfo.phone ||
              personalInfo.location) && (
              <div className="mb-6 border-b-2 border-slate-800 pb-6 text-center">
                <h1 className="text-4xl font-bold tracking-tight text-slate-900 uppercase">
                  {personalInfo.name || "Untitled Document"}
                </h1>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-sm text-slate-600">
                  {personalInfo.email && <span>{personalInfo.email}</span>}
                  {personalInfo.email && personalInfo.phone && <span>•</span>}
                  {personalInfo.phone && <span>{personalInfo.phone}</span>}
                  {(personalInfo.email || personalInfo.phone) && personalInfo.location && (
                    <span>•</span>
                  )}
                  {personalInfo.location && <span>{personalInfo.location}</span>}
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex flex-col gap-6">
              {/* Generic Content Section for Non-Resumes */}
              {getSectionContent("CONTENT").text && (
                <div className="prose prose-slate max-w-none text-sm leading-relaxed whitespace-pre-wrap text-slate-800">
                  {getSectionContent("CONTENT").text}
                </div>
              )}

              {/* Summary */}
              {summary.text && (
                <div>
                  <p className="text-sm leading-relaxed text-slate-700">{summary.text}</p>
                </div>
              )}

              {/* Experience */}
              {experience?.items && experience.items.length > 0 && (
                <div>
                  <h2 className="mb-4 border-b border-slate-300 pb-1 text-lg font-bold tracking-wider text-slate-900 uppercase">
                    Experience
                  </h2>
                  <div className="space-y-5">
                    {experience.items.map(
                      (
                        item: {
                          title?: string;
                          subtitle?: string;
                          date?: string;
                          description?: string;
                        },
                        idx: number
                      ) => (
                        <div key={idx}>
                          <div className="flex items-baseline justify-between">
                            <h3 className="text-[15px] font-bold text-slate-800">{item.title}</h3>
                            <span className="text-sm font-medium text-slate-600">{item.date}</span>
                          </div>
                          <div className="mb-2 text-sm font-medium text-slate-600">
                            {item.subtitle}
                          </div>
                          {item.description && (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700">
                              {item.description}
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Education */}
              {education?.items && education.items.length > 0 && (
                <div>
                  <h2 className="mb-4 border-b border-slate-300 pb-1 text-lg font-bold tracking-wider text-slate-900 uppercase">
                    Education
                  </h2>
                  <div className="space-y-4">
                    {education.items.map(
                      (item: { title?: string; subtitle?: string; date?: string }, idx: number) => (
                        <div key={idx} className="flex items-baseline justify-between">
                          <div>
                            <h3 className="text-[15px] font-bold text-slate-800">{item.title}</h3>
                            <div className="text-sm text-slate-600">{item.subtitle}</div>
                          </div>
                          <span className="text-sm font-medium text-slate-600">{item.date}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Skills */}
              {skills?.items && skills.items.length > 0 && (
                <div>
                  <h2 className="mb-4 border-b border-slate-300 pb-1 text-lg font-bold tracking-wider text-slate-900 uppercase">
                    Skills
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {skills.items.join(" • ")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
