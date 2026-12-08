"use client";

import { useRef, useState, useEffect, useMemo, useCallback, ChangeEvent, DragEvent } from "react";
import {
  FileText,
  CloudUpload,
  Plus,
  Trash2,
  Layers,
  X,
  ArrowUp,
  ArrowDown,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { usePDFConversionStore } from "@/app/store/usePDFConversionStore";
import { useSession } from "@/app/lib/auth-client";
import { PLAN_LIMITS, formatFileSize, type Plan } from "@/app/lib/plans";
import {
  isPdfFile,
  matchesPdfSource,
  PDF_SOURCE_FILTERS,
} from "@/app/lib/file/pdf-format-guards";
import PDFPageGrid from "@/components/pdf-converter/PDFPageGrid";

interface PDFUploadColumnProps {
  sourceId?: string;
  onConvert?: () => void;
  selectedFormatName?: string;
}

export default function PDFUploadColumn({
  sourceId = "pdf",
  onConvert,
  selectedFormatName,
}: PDFUploadColumnProps = {}) {
  const { data: session } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const userPlan: Plan =
    mounted && session?.user
      ? (((session.user as any).plan as Plan) ?? "FREE")
      : "GUEST";
  const planLimits = PLAN_LIMITS[userPlan];

  const {
    files,
    file,
    selectedIndex,
    selectedFormatId,
    stage,
    addFiles,
    removeFile,
    setSelectedIndex,
    reorderFiles,
    clearFiles,
    setPageManipulations,
    pageRotations,
    deletedPages,
    selectedPages,
  } = usePDFConversionStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pageModalOpen, setPageModalOpen] = useState(false);
  const [pageCount, setPageCount] = useState<number | null>(null);

  const activeFile = files[selectedIndex] || file || null;

  const effectiveSourceId = useMemo(
    () => (selectedFormatId === "images-to-pdf" ? "images" : sourceId),
    [selectedFormatId, sourceId]
  );

  const sourceFilter = useMemo(
    () => PDF_SOURCE_FILTERS[effectiveSourceId] ?? PDF_SOURCE_FILTERS.pdf,
    [effectiveSourceId]
  );

  // Extract page count for the PDF opened in the large modal
  useEffect(() => {
    if (!pageModalOpen || !activeFile || !isPdfFile(activeFile)) {
      setPageCount(null);
      return;
    }

    let isMounted = true;
    activeFile.arrayBuffer().then(async (buf) => {
      try {
        const { PDFDocument } = await import("@cantoo/pdf-lib");
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        if (isMounted) setPageCount(doc.getPageCount());
      } catch {
        if (isMounted) setPageCount(null);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [pageModalOpen, activeFile]);

  const handleIncomingFiles = useCallback(
    (incoming: File[]) => {
      const valid = incoming.filter((f) => matchesPdfSource(f, effectiveSourceId));
      const rejectedCount = incoming.length - valid.length;

      if (valid.length === 0) {
        toast.error(`Only ${sourceFilter.label} files are allowed for the selected source.`);
        return;
      }

      if (rejectedCount > 0) {
        toast.warning(
          `Skipped ${rejectedCount} file${rejectedCount > 1 ? "s" : ""} — only ${sourceFilter.label} allowed.`
        );
      }

      for (const f of valid) {
        if (f.size > planLimits.maxFileSizeBytes) {
          toast.error(
            `"${f.name}" exceeds the ${planLimits.label} limit of ${formatFileSize(planLimits.maxFileSizeBytes)}.`
          );
          return;
        }
      }

      addFiles(valid);
      toast.success(`Loaded ${valid.length} file${valid.length > 1 ? "s" : ""}`);
    },
    [effectiveSourceId, sourceFilter.label, planLimits, addFiles]
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      if (stage === "converting") return;
      handleIncomingFiles(Array.from(e.dataTransfer.files));
    },
    [stage, handleIncomingFiles]
  );

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleIncomingFiles(Array.from(e.target.files));
      }
      e.target.value = "";
    },
    [handleIncomingFiles]
  );

  const openPagesModalForIndex = useCallback(
    (idx: number) => {
      setSelectedIndex(idx);
      setPageModalOpen(true);
    },
    [setSelectedIndex]
  );

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        if (stage !== "converting") setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={handleDrop}
      className={`h-full flex flex-col min-h-0 studio-card p-4 sm:p-5 overflow-hidden transition-colors ${
        isDragging ? "ring-2 ring-red-500/60" : ""
      }`}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between shrink-0 pb-3 sm:pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="studio-badge-step">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="studio-step-title">
              {files.length > 0 ? `Uploaded Files (${files.length})` : "1. Document & Files"}
            </h2>
            <p className="studio-step-subtitle">
              {files.length > 0
                ? "Click any PDF card to organize pages in a large preview"
                : `Accepts ${sourceFilter.label}`}
            </p>
          </div>
        </div>

        {files.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={stage === "converting"}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-secondary hover:bg-secondary/80 text-foreground border border-border transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={clearFiles}
              disabled={stage === "converting"}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
              title="Clear all files"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={sourceFilter.accept}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scrollbar pt-4">
        {files.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`studio-dropzone p-8 text-center cursor-pointer flex flex-col items-center justify-center min-h-[280px] h-full gap-3.5 ${
              isDragging ? "drag-active" : ""
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-500">
              <CloudUpload className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Drag &amp; drop {sourceFilter.label} here
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Strictly accepts {sourceFilter.label} for the selected source
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-secondary border border-border text-xs font-medium text-foreground">
              <span>Browse files from device</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {files.map((f, idx) => {
              const isSelected = idx === selectedIndex;
              const isPdf = isPdfFile(f);
              return (
                <div
                  key={`${f.name}-${idx}`}
                  onClick={() => (isPdf ? openPagesModalForIndex(idx) : setSelectedIndex(idx))}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? "bg-red-500/5 border-red-500/40 shadow-sm"
                      : "bg-card border-border hover:border-red-500/30 hover:bg-accent/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-500 shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate" title={f.name}>
                          {f.name}
                        </p>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          #{idx + 1} · {formatFileSize(f.size)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(idx);
                      }}
                      disabled={stage === "converting"}
                      title="Remove file"
                      className="p-1 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    {isPdf ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openPagesModalForIndex(idx);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-secondary hover:bg-red-500/10 hover:text-red-500 border border-border text-[11px] font-semibold text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Layers className="w-3 h-3" />
                        <span>Pages Grid</span>
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono uppercase text-muted-foreground">
                        {f.name.split(".").pop()}
                      </span>
                    )}

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderFiles(idx, idx - 1);
                        }}
                        disabled={idx === 0 || stage === "converting"}
                        title="Move up"
                        className="p-1 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          reorderFiles(idx, idx + 1);
                        }}
                        disabled={idx === files.length - 1 || stage === "converting"}
                        title="Move down"
                        className="p-1 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Add More Files Card */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={stage === "converting"}
              className="min-h-[116px] rounded-xl border-2 border-dashed border-border hover:border-red-500/50 hover:bg-red-500/5 text-xs font-semibold text-muted-foreground hover:text-red-500 flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer p-4"
            >
              <Plus className="w-5 h-5" />
              <span>Add More Files</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Footer Plan Note + Convert CTA ─────────────────────────────── */}
      <div className="shrink-0 pt-3 mt-3 border-t border-border text-[11px] text-muted-foreground flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span>Tier: <strong className="text-foreground">{planLimits.label}</strong></span>
          <span>Max: <strong className="text-foreground">{formatFileSize(planLimits.maxFileSizeBytes)}</strong></span>
        </div>
        {onConvert && files.length > 0 && (
          <button
            type="button"
            onClick={onConvert}
            disabled={stage === "converting"}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 fill-white" />
            <span>Convert{selectedFormatName ? ` to ${selectedFormatName}` : ""}</span>
          </button>
        )}
      </div>

      {/* ── Large Pop-up Modal for Selected PDF Page Grid ──────────────── */}
      {pageModalOpen && activeFile && isPdfFile(activeFile) && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPageModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[88vh] bg-card border border-border rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-card-foreground"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-border shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-foreground truncate">
                  Organize Pages · {activeFile.name}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {pageCount !== null ? `${pageCount} pages · ` : ""}Rotate, delete, or select pages for this PDF
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPageModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(Object.keys(pageRotations).length > 0 ||
              deletedPages.length > 0 ||
              selectedPages.length > 0) && (
              <div className="flex flex-wrap gap-2 text-xs shrink-0">
                {Object.keys(pageRotations).length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/20">
                    {Object.keys(pageRotations).length} rotated
                  </span>
                )}
                {deletedPages.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-300 border border-red-500/20">
                    {deletedPages.length} deleted
                  </span>
                )}
                {selectedPages.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/20">
                    {selectedPages.length} selected
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto studio-scrollbar pr-1">
              <PDFPageGrid
                file={activeFile}
                onPageManipulationsChange={setPageManipulations}
              />
            </div>

            <div className="flex justify-end pt-3 border-t border-border shrink-0">
              <button
                type="button"
                onClick={() => setPageModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
