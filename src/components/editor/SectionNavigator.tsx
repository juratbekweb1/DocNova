import { DocumentSection } from "@prisma/client";
import { GripVertical, Plus } from "lucide-react";

interface SectionNavigatorProps {
  sections: DocumentSection[];
  activeSectionId: string | null;
  onSelectSection: (id: string) => void;
}

export function SectionNavigator({
  sections,
  activeSectionId,
  onSelectSection,
}: SectionNavigatorProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 p-4">
        <h2 className="text-sm font-semibold tracking-wider text-white uppercase">Sections</h2>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {/* We would wrap this in DragDropContext eventually for reordering */}
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => onSelectSection(section.id)}
            className={`flex w-full items-center justify-between rounded-md p-2 text-left text-sm transition-colors ${
              activeSectionId === section.id
                ? "bg-cyan-500/10 font-medium text-cyan-400"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase">{section.title || section.type}</span>
            </div>
            <GripVertical className="h-3 w-3 cursor-grab opacity-50 hover:opacity-100" />
          </button>
        ))}
      </div>

      <div className="border-t border-white/10 p-4">
        <button className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-white/20 py-2 text-xs font-medium text-slate-400 transition-colors hover:border-cyan-500/50 hover:text-cyan-400">
          <Plus className="h-3 w-3" /> Add Section
        </button>
      </div>
    </div>
  );
}
