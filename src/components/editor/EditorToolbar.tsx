import {
  Download,
  ArrowLeft,
  Undo,
  Redo,
  ZoomIn,
  ZoomOut,
  Share2,
  Check,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

interface EditorToolbarProps {
  title: string;
  onTitleChange: (title: string) => void;
  isSaving: boolean;
  lastSaved: Date;
}

export function EditorToolbar({ title, onTitleChange, isSaving, lastSaved }: EditorToolbarProps) {
  const [timeAgo, setTimeAgo] = useState("");

  useEffect(() => {
    const updateTime = () => {
      setTimeAgo(formatDistanceToNow(lastSaved, { addSuffix: true }));
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, [lastSaved]);

  return (
    <header className="bg-surface z-10 flex h-[60px] shrink-0 items-center justify-between border-b border-white/5 px-4 shadow-sm md:px-6">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/documents"
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="hidden h-4 w-px bg-white/10 sm:block"></div>
        <div className="flex flex-col justify-center">
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            className="-ml-2 min-w-[150px] rounded bg-transparent px-2 py-0.5 text-sm font-semibold text-white transition-colors hover:bg-white/5 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none md:min-w-[250px]"
          />
          <div className="mt-0.5 flex items-center gap-1.5 px-2">
            {isSaving ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-cyan-400" />
                <span className="text-[10px] font-medium text-cyan-400">Saving...</span>
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-slate-500" />
                <span className="text-[10px] font-medium text-slate-500">Saved {timeAgo}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        <div className="hidden items-center gap-1 rounded-md border border-white/5 bg-white/5 p-1 md:flex">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-sm text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Undo className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-sm text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Redo className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="mr-2 hidden items-center gap-1 rounded-md border border-white/5 bg-white/5 p-1 lg:flex">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-sm text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="px-2 text-xs font-medium text-slate-300">100%</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-sm text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
        </div>

        <Button
          variant="outline"
          className="hidden h-9 items-center gap-2 border-white/10 bg-transparent text-slate-300 transition-colors hover:bg-white/5 hover:text-white sm:flex"
        >
          <Share2 className="h-4 w-4" /> Share
        </Button>
        <Button className="h-9 items-center gap-2 border-0 bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/20 transition-all hover:scale-105 active:scale-95">
          <Download className="h-4 w-4" /> Export
        </Button>
      </div>
    </header>
  );
}
