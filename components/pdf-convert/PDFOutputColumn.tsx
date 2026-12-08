"use client";

import { useMemo, useEffect, useState } from "react";
import {
  RotateCcw,
  CheckCircle2,
  Download,
  AlertCircle,
  XCircle,
  FileText,
  Sparkles,
  Link as LinkIcon,
  Layers,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { SpinnerLoader } from "@/lib/components/ui/loaders";
import { toast } from "sonner";
import { usePDFConversionStore } from "@/app/store/usePDFConversionStore";
import { formatFileSize } from "@/app/lib/plans";
import { PDF_FORMAT_OPTIONS } from "@/app/utils/vars";
import { triggerBrowserDownload } from "@/app/lib/utils/download";

interface PDFOutputColumnProps {
  onRetry?: () => void;
}

export default function PDFOutputColumn({ onRetry }: PDFOutputColumnProps = {}) {
  const {
    stage,
    file,
    files,
    selectedFormatId,
    outputFile,
    outputBlobUrl,
    outputFileName,
    outputSize,
    error,
    jobStatus,
    jobId,
    progress,
    resetConversion,
    resetAll,
    startConversion,
  } = usePDFConversionStore();

  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const selectedFormatDef = useMemo(() => {
    return (
      PDF_FORMAT_OPTIONS.find((f) => f.id === selectedFormatId) ||
      PDF_FORMAT_OPTIONS[0]
    );
  }, [selectedFormatId]);

  const activeFile = file || files[0] || null;

  useEffect(() => {
    if (!outputFile) {
      setDownloadUrl(null);
      return;
    }
    const url = URL.createObjectURL(outputFile);
    setDownloadUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [outputFile]);

  const outputName = useMemo(() => {
    if (outputFileName) return outputFileName;
    const base = activeFile?.name.substring(0, activeFile.name.lastIndexOf(".")) || "converted";
    return `${base}${selectedFormatDef.extension}`;
  }, [outputFileName, activeFile, selectedFormatDef]);

  const handleDownload = () => {
    if (!downloadUrl) return;
    triggerBrowserDownload(downloadUrl, outputName);
    toast.success(`Downloaded ${outputName}`);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Studio link copied to clipboard!");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  // Original vs Converted size comparison
  const totalOriginalBytes = files.reduce((acc, f) => acc + f.size, 0) || activeFile?.size || 0;
  const convertedBytes = outputSize || 0;
  const hasSavings =
    totalOriginalBytes > 0 &&
    convertedBytes > 0 &&
    convertedBytes < totalOriginalBytes;
  const savingsPct = hasSavings
    ? Math.round(((totalOriginalBytes - convertedBytes) / totalOriginalBytes) * 100)
    : 0;

  return (
    <section className="h-full flex flex-col min-h-0 studio-card p-6 sm:p-8 overflow-y-auto studio-scrollbar items-center justify-center">
      {/* ── Centered Single-Screen Body ─────────────────────────────────── */}
      <div className="w-full max-w-lg space-y-4">
        {/* State: CONVERTING / PROCESSING */}
        {stage === "converting" && (
          <div className="p-6 rounded-2xl bg-card border border-border text-center space-y-4 animate-in fade-in shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-600/15 border border-red-500/30 flex items-center justify-center text-red-500">
              <SpinnerLoader size="md" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-semibold mb-2">
                <span>
                  ⚡ {jobStatus ? `Queue: ${jobStatus}` : progress > 0 && progress < 75 ? "Uploading" : "Processing"}
                </span>
                {jobId && <span className="font-mono text-muted-foreground">({jobId.slice(0, 8)})</span>}
              </div>

              <h4 className="text-base font-bold text-foreground">
                {jobStatus === "QUEUED"
                  ? "Queued in background worker..."
                  : jobStatus === "PROCESSING"
                  ? "Worker processing document..."
                  : progress > 0 && progress < 75
                  ? `Uploading document (${Math.min(100, Math.round((progress / 70) * 100))}%)...`
                  : "Processing document on server..."}
              </h4>

              <p className="text-xs text-muted-foreground mt-1">
                Target: {selectedFormatDef.name} ({selectedFormatDef.extension})
              </p>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-red-600 to-rose-400 h-full transition-all duration-300 rounded-full"
                style={{ width: `${Math.max(15, progress || 60)}%` }}
              />
            </div>

            {progress > 0 && (
              <p className="text-[11px] font-mono text-muted-foreground">{progress}% complete</p>
            )}

            <button
              type="button"
              onClick={resetConversion}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 transition-colors cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Conversion</span>
            </button>
          </div>
        )}

        {/* State: COMPLETED */}
        {stage === "completed" && outputFile && (
          <div className="p-5 rounded-2xl bg-green-500/10 border border-green-500/30 space-y-4 animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-green-500/20 border border-green-500/40 flex items-center justify-center text-green-500 shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-green-500 bg-green-500/15 px-2 py-0.5 rounded border border-green-500/30">
                  Ready for Download
                </span>
                <h4 className="text-sm font-bold text-foreground truncate mt-1" title={outputName}>
                  {outputName}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Size: {formatFileSize(convertedBytes)}
                </p>
              </div>
            </div>

            {/* Compression savings pill */}
            {hasSavings && (
              <div className="p-2.5 rounded-xl bg-green-500/10 border border-green-500/20 text-xs text-green-600 dark:text-green-300 flex items-center justify-between">
                <span>Optimized Size:</span>
                <span className="font-bold text-green-600 dark:text-green-400">-{savingsPct}% smaller</span>
              </div>
            )}

            {/* Action buttons */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleDownload}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-green-600/30 transition-all text-sm cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Converted File</span>
              </button>

              <button
                type="button"
                onClick={resetAll}
                className="w-full py-2.5 px-3 rounded-xl bg-secondary hover:bg-secondary/80 text-xs font-semibold text-foreground border border-border transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Convert Another</span>
              </button>
            </div>
          </div>
        )}

        {/* State: ERROR */}
        {stage === "error" && (
          <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/30 space-y-4 animate-in fade-in text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-500">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">Conversion Failed</h4>
              <p className="text-xs text-red-600 dark:text-red-300 leading-relaxed">
                {error || "An error occurred during conversion. Please check your options and retry."}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => (onRetry ? onRetry() : resetConversion())}
                className="py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={resetConversion}
                className="py-2.5 px-3 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs border border-border transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Back to Files</span>
              </button>
            </div>
          </div>
        )}

        {/* State: IDLE / READY (Awaiting conversion) */}
        {(stage === "idle" || stage === "ready") && (
          <div className="p-6 rounded-2xl bg-card border border-border text-center space-y-3.5 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
              <FileText className="w-6 h-6" />
            </div>

            <div>
              <h4 className="text-sm font-bold text-foreground">
                {activeFile ? "Ready to Convert" : "Awaiting Document"}
              </h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                {activeFile
                  ? `Selected operation: ${selectedFormatDef.name}. Click convert when ready.`
                  : "Upload a document in column 1 to start converting."}
              </p>
            </div>

            {activeFile && (
              <div className="p-3 rounded-xl bg-muted/40 border border-border text-left text-xs space-y-1.5">
                <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                  <span>Input:</span>
                  <span className="text-foreground truncate max-w-[140px] font-medium">{activeFile.name}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                  <span>Format:</span>
                  <span className="text-red-500 font-semibold">{selectedFormatDef.name}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                  <span>Output Name:</span>
                  <span className="font-mono text-foreground truncate max-w-[140px]">{outputName}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Studio Security & Engine Guarantee */}
        <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 text-[11px] text-muted-foreground shadow-sm">
          <div className="flex items-center gap-1.5 text-foreground font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Private &amp; Secure Processing</span>
          </div>
          <p className="text-[10px] text-muted-foreground leading-normal">
            Documents are transformed in isolated containers and automatically removed.
          </p>
        </div>
      </div>
    </section>
  );
}
