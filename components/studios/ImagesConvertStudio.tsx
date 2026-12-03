"use client";

import { useMemo } from "react";
import { ArrowRight, FolderOpen, FileOutput } from "lucide-react";
import StudioCategoryRail from "@/components/studios/StudioCategoryRail";
import UploadColumn from "@/components/images-convert/UploadColumn";
import TypeSelectionColumn from "@/components/images-convert/TypeSelectionColumn";
import OutputColumn from "@/components/images-convert/OutputColumn";
import { useImageConversionStore } from "@/app/store/useImageConversionStore";

export default function ImagesConvertStudio() {
  const { files, selectedFormatId, quality } = useImageConversionStore();

  const totalSizeMB = useMemo(() => {
    const bytes = files.reduce((sum, f) => sum + f.size, 0);
    return (bytes / (1024 * 1024)).toFixed(2);
  }, [files]);

  return (
    <div className="w-full h-full min-h-0 grid grid-cols-1 lg:grid-cols-[220px_1fr_320px] bg-background text-foreground overflow-hidden">
      {/* Zone 1: Left Navigation Rail (Stitch Images Conversion) */}
      <StudioCategoryRail activeCategory="images" />

      {/* Zone 2: Main Images Workspace */}
      <main className="min-w-0 min-h-0 flex flex-col bg-grid-pattern overflow-y-auto lg:overflow-hidden p-4 lg:p-5 gap-4">
        {/* Stitch Header + Format Flow Banner */}
        <header className="shrink-0 flex flex-col gap-3 pb-3 border-b border-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">Images Conversion</h1>
              <p className="text-xs text-muted-foreground">
                Batch convert, resize, compress, and strip EXIF metadata across 12 image formats.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-card border border-border font-mono text-[11px] text-foreground tabular-nums">
                {files.length} {files.length === 1 ? "FILE" : "FILES"}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {totalSizeMB} MB total
              </span>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="bg-muted/40 border border-border rounded-lg px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-red-500 shrink-0" />
                <span className="text-xs font-semibold text-foreground">Source Images</span>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">JPG, PNG, WEBP, HEIC</span>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
              <span className="text-[11px] font-medium">Converted To</span>
              <ArrowRight className="w-4 h-4 text-red-500" />
            </div>

            <div className="bg-muted/40 border border-border rounded-lg px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileOutput className="w-4 h-4 text-red-500 shrink-0" />
                <span className="text-xs font-semibold text-foreground">Output Format</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px] text-muted-foreground">Q{quality}%</span>
                <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-mono text-[10px] font-bold uppercase shrink-0">
                  {selectedFormatId}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Two-Column Upload + Format/Tools Grid */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto md:overflow-hidden studio-scrollbar">
          <div className="min-h-[420px] md:h-full min-h-0">
            <UploadColumn />
          </div>
          <div className="min-h-[420px] md:h-full min-h-0">
            <TypeSelectionColumn />
          </div>
        </div>
      </main>

      {/* Zone 3: Right Output Section Sidebar */}
      <aside aria-label="Output Section" className="min-h-[360px] lg:h-full min-h-0 border-t lg:border-t-0 lg:border-l border-border bg-card/40 p-4">
        <OutputColumn />
      </aside>
    </div>
  );
}
