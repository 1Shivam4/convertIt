"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { CloudUpload, FileText, X, Loader2, Zap } from "lucide-react";
import { toast } from "sonner";
import { useConverterStore } from "../app/store/useFileDetectionStore";
import { useImageConversionStore } from "../app/store/useImageConversionStore";
import { usePDFConversionStore } from "../app/store/usePDFConversionStore";
import { detectFileType } from "../app/lib/file/detect_file_types";
import { useSession } from "../app/lib/auth-client";
import {
  PLAN_LIMITS,
  formatFileSize,
  getUpgradeMessage,
  type Plan,
} from "../app/lib/plans";
import {
  validateImageBatch,
  isSupportedImageFile,
  isKnownImageFile,
} from "../app/lib/file/image-format-guards";
import {
  isPdfFile,
  isDocumentForPdf,
  verifyPdfMagicBytes,
} from "../app/lib/file/pdf-format-guards";
import MediaToConvertor from "./MediaToConvertor";

export default function FileDropzone() {
  const router = useRouter();
  const { data: session } = useSession();
  const userPlan: Plan = session?.user
    ? (((session.user as any).plan as Plan) ?? "FREE")
    : "GUEST";
  const planLimits = PLAN_LIMITS[userPlan];

  const {
    file,
    stage,
    sourceType,
    error,
    setFile,
    addFiles,
    setSourceType,
    setError,
    reset,
  } = useConverterStore();

  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFileSize = (filesToCheck: File[]): boolean => {
    for (const f of filesToCheck) {
      if (f.size > planLimits.maxFileSizeBytes) {
        setError(getUpgradeMessage(userPlan, f.size));
        return false;
      }
    }
    return true;
  };

  const processFile = async (file: File) => {
    if (!validateFileSize([file])) return;

    // 1. Image check
    if (isSupportedImageFile(file)) {
      reset();
      useImageConversionStore.getState().clearFiles();
      useImageConversionStore.getState().addFiles([file]);
      router.push("/images-convert");
      return;
    }

    // 2. Direct PDF check (Extension, MIME, or binary %PDF- magic bytes)
    const isDirectPdf = isPdfFile(file) || (await verifyPdfMagicBytes(file));
    if (isDirectPdf) {
      reset();
      usePDFConversionStore.getState().setFile(file);
      router.push("/pdf");
      return;
    }

    // 3. Document check (Word, Excel, PowerPoint, Text, Markdown, HTML, RTF, CSV, EPUB)
    if (isDocumentForPdf(file)) {
      reset();
      usePDFConversionStore.getState().setFile(file);
      router.push("/pdf");
      return;
    }

    if (isKnownImageFile(file)) {
      const val = validateImageBatch([file]);
      if (!val.allowed) {
        setError(val.message || "Unsupported image format.");
        toast.error(val.message || "Unsupported image format.");
        return;
      }
    }

    try {
      const type = await detectFileType(file);

      if (!type) {
        setError("Unable to determine the file type.");
        return;
      }

      if (type.extension === "pdf" || isDocumentForPdf({ name: file.name, type: type.mimeType })) {
        reset();
        usePDFConversionStore.getState().setFile(file);
        router.push("/pdf");
        return;
      }

      setFile(file);
      setSourceType(type);
    } catch (error) {
      console.error("File detection failed:", error);
      setError("Failed to detect the file type.");
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragging(false);

    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length === 0) return;

    // Check if any image files are present
    const hasImages = dropped.some(isKnownImageFile);
    if (hasImages) {
      const validation = validateImageBatch(dropped);
      if (!validation.allowed) {
        setError(validation.message || "Invalid files uploaded.");
        toast.error(validation.message || "Invalid files uploaded.");
        return;
      }

      const maxBatch = planLimits.maxBatchImages || 10;
      if (dropped.length > maxBatch) {
        setError(
          `Your ${planLimits.label} plan allows up to ${maxBatch} images per batch. Upgrade to Standard (30) or Pro (50) for larger batches.`
        );
        return;
      }
      if (!validateFileSize(dropped)) return;
      reset();
      addFiles(dropped);
      useImageConversionStore.getState().clearFiles();
      useImageConversionStore.getState().addFiles(dropped);
      setSourceType({ extension: "img", mimeType: "image/jpeg" });
      router.push("/images-convert");
      return;
    }

    // Multi-file drop: if all files are PDFs or documents for PDF, load them into PDF Studio
    const allDocuments = dropped.every(
      (f) => isPdfFile(f) || isDocumentForPdf(f)
    );

    if (dropped.length > 1 && allDocuments) {
      if (!validateFileSize(dropped)) return;
      reset();
      usePDFConversionStore.getState().clearFiles();
      usePDFConversionStore.getState().addFiles(dropped);
      router.push("/pdf?tool=merge");
      return;
    }

    // Single file (or mixed drop) — use normal detection on the first file
    await processFile(dropped[0]);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    const hasImages = selected.some(isKnownImageFile);
    if (hasImages) {
      const validation = validateImageBatch(selected);
      if (!validation.allowed) {
        setError(validation.message || "Invalid files uploaded.");
        toast.error(validation.message || "Invalid files uploaded.");
        return;
      }

      const maxBatch = planLimits.maxBatchImages || 10;
      if (selected.length > maxBatch) {
        setError(
          `Your ${planLimits.label} plan allows up to ${maxBatch} images per batch. Upgrade to Standard (30) or Pro (50) for larger batches.`
        );
        return;
      }
      if (!validateFileSize(selected)) return;
      reset();
      useImageConversionStore.getState().clearFiles();
      useImageConversionStore.getState().addFiles(selected);
      router.push("/images-convert");
      return;
    }

    const allDocuments = selected.every(
      (f) => isPdfFile(f) || isDocumentForPdf(f)
    );

    if (selected.length > 1 && allDocuments) {
      if (!validateFileSize(selected)) return;
      reset();
      usePDFConversionStore.getState().clearFiles();
      usePDFConversionStore.getState().addFiles(selected);
      router.push("/pdf?tool=merge");
    } else {
      await processFile(selected[0]);
    }

    e.target.value = "";
  };

  const handleRemoveFile = () => {
    reset();
  };

  if (stage === "detecting") {
    return (
      <div className="w-full max-w-7xl mx-auto">
        <div className="relative bg-card backdrop-blur-md rounded-2xl border border-border p-12 text-center text-card-foreground shadow-xl">
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center">
              <Loader2 className="w-7 h-7 text-red-500 animate-spin" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-foreground">
                Detecting file type...
              </h3>

              {file && (
                <p className="mt-1 text-sm text-muted-foreground">{file.name}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render conversion interface when file is ready (Media only on home page)
  if (
    file &&
    (stage === "ready" ||
      stage === "converting" ||
      stage === "completed" ||
      stage === "error")
  ) {
    const isMedia =
      sourceType?.mimeType?.startsWith("video/") ||
      sourceType?.mimeType?.startsWith("audio/") ||
      file.type.startsWith("video/") ||
      file.type.startsWith("audio/");

    if (isMedia) {
      return <MediaToConvertor />;
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto relative z-20">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {error && (
        <div className="mb-4 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start justify-between gap-3 animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <span className="p-1 rounded-md bg-red-500/20 text-red-400 mt-0.5 shrink-0">
              <X className="w-3.5 h-3.5" />
            </span>
            <p className="font-medium leading-relaxed">{error}</p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              reset();
            }}
            className="text-red-400/80 hover:text-red-300 p-1 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`
          relative
          bg-card/90
          backdrop-blur-md
          rounded-3xl
          border-2
          transition-all
          duration-300
          p-8 md:p-12
          text-center
          cursor-pointer
          group
          shadow-xl
          ${
            isDragging
              ? "border-red-500 bg-red-500/10 scale-[1.01]"
              : "border-border hover:border-red-500/40 hover:bg-accent/40"
          }
        `}
      >
        <div className="flex flex-col items-center justify-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-red-600/15 border border-red-500/30 flex items-center justify-center text-red-500 group-hover:scale-110 transition-all duration-300">
            <CloudUpload className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
              Select your file here to get started
            </h3>

            <p className="text-sm md:text-base text-muted-foreground">
              Drag and drop your file here, or browse from your device
            </p>

            <div className="pt-2 flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-muted/60 border border-border text-xs font-medium text-muted-foreground">
                <Zap className="w-3.5 h-3.5 text-yellow-500" />
                {planLimits.label} Plan: Max{" "}
                {formatFileSize(planLimits.maxFileSizeBytes)}
                {userPlan === "GUEST" && " (Sign up for 40 MB)"}
                {userPlan === "FREE" && " (Upgrade for 200 MB)"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white font-bold px-8 py-3.5 rounded-xl text-base shadow-lg shadow-red-600/30 transition-all cursor-pointer"
          >
            <CloudUpload className="w-5 h-5" />
            Choose Files
          </button>

          {/* Quick Format Shortcuts */}
          <div className="pt-4 border-t border-border/60 w-full flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mr-1">Popular:</span>
            {[
              { label: "PDF to Word", href: "/pdf?tool=docx" },
              { label: "Compress PDF", href: "/pdf?tool=compress" },
              { label: "Convert to WebP", href: "/images-convert?tool=webp" },
              { label: "Video to MP3", href: "/media?tool=mp3" },
              { label: "JSON ⇋ YAML", href: "/developer" },
            ].map((shortcut) => (
              <button
                key={shortcut.label}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  router.push(shortcut.href);
                }}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground border border-border hover:border-red-500/40 transition-colors cursor-pointer"
              >
                {shortcut.label}
              </button>
            ))}
          </div>
        </div>

        {file && (
          <div
            className="mt-6 pt-6 border-t border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-5 h-5 text-red-500 shrink-0" />

                <div className="min-w-0 text-left">
                  <p className="text-sm font-medium text-foreground truncate">
                    {file.name}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {(file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRemoveFile}
                className="text-muted-foreground hover:text-red-500 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
