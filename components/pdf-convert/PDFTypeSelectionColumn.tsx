"use client";

import { useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  FileText,
  SlidersHorizontal,
  Wrench,
  Zap,
  Check,
  CornerDownLeft,
} from "lucide-react";
import { usePDFConversionStore } from "@/app/store/usePDFConversionStore";
import { PDF_FORMAT_OPTIONS } from "@/app/utils/vars";
import {
  pdfConverterSchema,
  PDFConverterFormValues,
} from "@/app/lib/schemas/pdfConverterSchema";
import { usePDFConversion } from "@/app/hooks/usePDFConversion";
import { ButtonLoader } from "@/lib/components/ui/loaders";
import PDFSpecialToolPanels from "./PDFSpecialToolPanels";

export default function PDFTypeSelectionColumn() {
  const {
    files,
    file,
    stage,
    selectedPages,
    activeCategory,
    setSelectedFormatId,
    setActiveCategory,
    setRotateAngle,
    setPdfaVersion,
  } = usePDFConversionStore();

  const router = useRouter();
  const searchParams = useSearchParams();
  const toolParam = searchParams.get("tool");

  const activeFile = file || files[0];
  const fileExt = activeFile?.name.split(".").pop()?.toLowerCase();
  const isPdf = Boolean(fileExt === "pdf" || activeFile?.type === "application/pdf");
  const isDocument = Boolean(
    fileExt &&
    [
      "doc",
      "docx",
      "xls",
      "xlsx",
      "ppt",
      "pptx",
      "odt",
      "ods",
      "odp",
      "rtf",
      "txt",
      "md",
      "html",
      "epub",
      "csv",
    ].includes(fileExt),
  );

  // ── 1. React Hook Form with Zod Resolver ───────────────────────────────────
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PDFConverterFormValues>({
    resolver: zodResolver(pdfConverterSchema),
    defaultValues: {
      selectedFormatId:
        toolParam && PDF_FORMAT_OPTIONS.some((f) => f.id === toolParam)
          ? toolParam
          : "compress",
      rotateAngle: "90",
      pdfaVersion: "PDF/A-1b",
      password: "",
      splitSpan: "",
      watermarkText: "CONFIDENTIAL",
      htmlContent: "",
      markdownContent: "",
      pageSize: "A4",
      orientation: "portrait",
      margin: "small",
      fit: "contain",
      editOperationsJson: "[]",
    },
  });

  const selectedFormatId = watch("selectedFormatId");
  const rotateAngle = watch("rotateAngle");
  const pdfaVersion = watch("pdfaVersion");

  // ── 2. TanStack Query Conversion Hook ──────────────────────────────────────
  const { convertDocument, isPending } = usePDFConversion();

  const onSubmit = (values: PDFConverterFormValues) => {
    convertDocument(values);
  };

  // Sync format when URL query param changes
  useEffect(() => {
    if (toolParam && PDF_FORMAT_OPTIONS.some((f) => f.id === toolParam)) {
      setValue("selectedFormatId", toolParam, { shouldValidate: true });
      setSelectedFormatId(toolParam);
      const target = PDF_FORMAT_OPTIONS.find((f) => f.id === toolParam);
      if (target && activeCategory !== "all" && activeCategory !== target.category) {
        setActiveCategory(target.category as any);
      }
    }
  }, [toolParam, activeCategory, setValue, setSelectedFormatId, setActiveCategory]);

  // Sync visual page selections with splitSpan form field
  useEffect(() => {
    if (selectedPages.length > 0 && selectedFormatId === "split") {
      setValue("splitSpan", selectedPages.map((p) => p + 1).join(", "), {
        shouldValidate: true,
      });
    }
  }, [selectedPages, selectedFormatId, setValue]);

  // Automatically switch format based on uploaded file type
  useEffect(() => {
    if (!activeFile) return;

    if (!isPdf && isDocument) {
      if (selectedFormatId !== "pdf") {
        setValue("selectedFormatId", "pdf", { shouldValidate: true });
        setSelectedFormatId("pdf");
        setActiveCategory("document");
      }
    } else if (isPdf) {
      if (selectedFormatId === "pdf") {
        const fallback =
          toolParam && PDF_FORMAT_OPTIONS.some((f) => f.id === toolParam && f.id !== "pdf")
            ? toolParam
            : "compress";
        setValue("selectedFormatId", fallback, { shouldValidate: true });
        setSelectedFormatId(fallback);
        setActiveCategory("tools");
      }
    }
  }, [activeFile?.name, isPdf, isDocument, selectedFormatId, toolParam, setValue, setSelectedFormatId, setActiveCategory]);

  const selectedFormatDef = useMemo(() => {
    return PDF_FORMAT_OPTIONS.find((f) => f.id === selectedFormatId) || PDF_FORMAT_OPTIONS[0];
  }, [selectedFormatId]);

  // Filter formats dynamically by active input file and tab
  const visibleFormats = useMemo(() => {
    if (activeFile && !isPdf && isDocument) {
      return PDF_FORMAT_OPTIONS.filter((f) => f.id === "pdf");
    }

    let list = PDF_FORMAT_OPTIONS;
    if (activeFile && isPdf) {
      list = PDF_FORMAT_OPTIONS.filter((f) => f.id !== "pdf");
    }

    if (activeCategory === "all") return list;
    if (activeCategory === "document") {
      return list.filter((f) => f.category === "document");
    }
    return list.filter((f) => f.category === "tools");
  }, [activeCategory, activeFile, isPdf, isDocument]);

  const handleSelectFormat = useCallback((fmtId: string) => {
    setValue("selectedFormatId", fmtId, { shouldValidate: true });
    setSelectedFormatId(fmtId);
    router.replace(`/pdf?tool=${fmtId}`, { scroll: false });
  }, [setValue, setSelectedFormatId, router]);

  const handleSelectAngle = (angle: "90" | "180" | "270") => {
    setValue("rotateAngle", angle, { shouldValidate: true });
    setRotateAngle(angle);
  };

  const handleSelectPdfa = (ver: "PDF/A-1b" | "PDF/A-2b" | "PDF/A-3b") => {
    setValue("pdfaVersion", ver, { shouldValidate: true });
    setPdfaVersion(ver);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="h-full flex flex-col min-h-0 studio-card p-4 sm:p-5 overflow-hidden"
    >
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between shrink-0 pb-3 sm:pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="studio-badge-step">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h2 className="studio-step-title">2. Operations &amp; Format</h2>
            <p className="studio-step-subtitle">Choose conversion target or PDF tool</p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2 py-1 rounded-lg border border-border">
          <CornerDownLeft className="w-3 h-3 text-muted-foreground" />
          <span>Press </span>
          <kbd className="px-1 py-0.2 bg-muted-foreground/20 rounded font-mono text-[9px] text-foreground">Enter</kbd>
        </div>
      </div>

      {/* ── Tabs Navigation ────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/40 border border-border shrink-0 my-3">
        {[
          { id: "all", label: "All Tools", icon: Zap },
          { id: "document", label: "Convert", icon: FileText },
          { id: "tools", label: "PDF Tools", icon: Wrench },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id as any)}
              className={`py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isActive ? "bg-red-600 text-white shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Scrollable Body ────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scrollbar space-y-4 pr-1">
        {/* Contextual Direction Badge */}
        {activeFile && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/40 border border-border text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
            <span className="text-muted-foreground">
              {isPdf ? (
                <>
                  <strong className="text-foreground">PDF Document Active:</strong> Choose a PDF operation below (Compress,
                  Images, Protect, Rotate, Split)
                </>
              ) : isDocument ? (
                <>
                  <strong className="text-foreground">{fileExt?.toUpperCase()} Document Active:</strong> Converting directly
                  to standard PDF format
                </>
              ) : (
                <>
                  <strong className="text-foreground">File Active:</strong> Choose your target conversion format
                </>
              )}
            </span>
          </div>
        )}

        {/* Format Tiles Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {visibleFormats.map((fmt) => {
            const isSelected = fmt.id === selectedFormatId;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => handleSelectFormat(fmt.id)}
                disabled={isPending}
                className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                  isSelected
                    ? "bg-red-500/10 border-red-500 text-foreground shadow-md shadow-red-600/10"
                    : "bg-card border-border text-foreground hover:border-red-500/30 hover:bg-accent/40"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-red-500 font-bold bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20">
                    {fmt.extension || "PDF"}
                  </span>
                  {isSelected && (
                    <div className="w-4 h-4 rounded-full bg-red-600 flex items-center justify-center text-white">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground leading-tight">{fmt.name}</h4>
                  <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{fmt.description}</p>
                </div>
              </button>
            );
          })}
        </div>
        {errors.selectedFormatId && (
          <p className="text-xs text-red-400 mt-1">{errors.selectedFormatId.message}</p>
        )}

        {/* Selected Tool Options Panel */}
        <div className="p-3.5 rounded-xl bg-card border border-border space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <span>Configuration:</span>
              <span className="text-red-500">{selectedFormatDef.name}</span>
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">{selectedFormatDef.category}</span>
          </div>

          {/* Rotate Options */}
          {selectedFormatId === "rotate" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Rotation Angle</label>
              <div className="grid grid-cols-3 gap-2">
                {(["90", "180", "270"] as const).map((angle) => (
                  <button
                    key={angle}
                    type="button"
                    onClick={() => handleSelectAngle(angle)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      rotateAngle === angle
                        ? "bg-red-600 text-white border-red-500"
                        : "bg-secondary text-foreground border-border hover:bg-secondary/80"
                    }`}
                  >
                    {angle}°
                  </button>
                ))}
              </div>
              {errors.rotateAngle && (
                <p className="text-xs text-red-500 mt-1">{errors.rotateAngle.message}</p>
              )}
            </div>
          )}

          {/* Split / Extract Options */}
          {selectedFormatId === "split" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Page Range</label>
              <input
                type="text"
                {...register("splitSpan")}
                placeholder="e.g. 1-3, 5, 8-10"
                className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500"
              />
              {errors.splitSpan && (
                <p className="text-xs text-red-500 mt-1">{errors.splitSpan.message}</p>
              )}
              <p className="text-[10px] text-muted-foreground">
                Or select specific pages in the interactive Pages Grid in column 1.
              </p>
            </div>
          )}

          {/* Watermark Options */}
          {selectedFormatId === "watermark" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Watermark Text</label>
              <input
                type="text"
                {...register("watermarkText")}
                placeholder="CONFIDENTIAL"
                className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500"
              />
              {errors.watermarkText && (
                <p className="text-xs text-red-500 mt-1">{errors.watermarkText.message}</p>
              )}
            </div>
          )}

          {/* Encrypt Password */}
          {selectedFormatId === "encrypt" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Set Document Password</label>
              <input
                type="password"
                {...register("password")}
                placeholder="Enter password to lock PDF..."
                className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500"
              />
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>
              )}
            </div>
          )}

          {/* Decrypt Password */}
          {selectedFormatId === "decrypt" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Current PDF Password</label>
              <input
                type="password"
                {...register("password")}
                placeholder="Enter password to unlock PDF..."
                className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500"
              />
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>
              )}
            </div>
          )}

          {/* PDF/A Standard */}
          {selectedFormatId === "pdfa" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Archival Standard</label>
              <div className="grid grid-cols-3 gap-2">
                {(["PDF/A-1b", "PDF/A-2b", "PDF/A-3b"] as const).map((ver) => (
                  <button
                    key={ver}
                    type="button"
                    onClick={() => handleSelectPdfa(ver)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      pdfaVersion === ver
                        ? "bg-red-600 text-white border-red-500"
                        : "bg-secondary text-foreground border-border hover:bg-secondary/80"
                    }`}
                  >
                    {ver}
                  </button>
                ))}
              </div>
              {errors.pdfaVersion && (
                <p className="text-xs text-red-500 mt-1">{errors.pdfaVersion.message}</p>
              )}
            </div>
          )}

          {/* HTML to PDF Content */}
          {selectedFormatId === "html-to-pdf" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">HTML Source</label>
              <textarea
                {...register("htmlContent")}
                rows={4}
                placeholder="<h1>Hello World</h1><p>Converted via Gotenberg</p>"
                className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:border-red-500"
              />
              {errors.htmlContent && (
                <p className="text-xs text-red-500 mt-1">{errors.htmlContent.message}</p>
              )}
            </div>
          )}

          {/* Markdown to PDF Content */}
          {selectedFormatId === "markdown-to-pdf" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Markdown Source</label>
              <textarea
                {...register("markdownContent")}
                rows={4}
                placeholder="# Document Title&#10;&#10;Write markdown content here..."
                className="w-full bg-background border border-border rounded-lg p-2.5 text-xs text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:border-red-500"
              />
              {errors.markdownContent && (
                <p className="text-xs text-red-500 mt-1">{errors.markdownContent.message}</p>
              )}
            </div>
          )}

          {/* Images to PDF & Edit PDF Panels */}
          <PDFSpecialToolPanels
            selectedFormatId={selectedFormatId}
            activeFile={activeFile || null}
            setValue={setValue}
            watch={watch}
          />

          {/* General descriptions if no extra form needed */}
          {!["rotate", "split", "watermark", "encrypt", "decrypt", "pdfa", "html-to-pdf", "markdown-to-pdf", "images-to-pdf", "edit"].includes(
            selectedFormatId,
          ) && (
            <p className="text-xs text-muted-foreground leading-relaxed">
              {selectedFormatDef.description}. Powered by high-speed serverless conversion engine.
            </p>
          )}
        </div>
      </div>

      {/* ── Convert Submit Button ──────────────────────────────────────── */}
      <div className="shrink-0 pt-3 border-t border-border">
        <button
          type="submit"
          disabled={isPending || (!activeFile && selectedFormatId !== "html-to-pdf" && selectedFormatId !== "markdown-to-pdf")}
          className="w-full py-3.5 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-600/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {isPending ? (
            <ButtonLoader label="Converting Document..." />
          ) : (
            <>
              <Zap className="w-4 h-4 fill-white" />
              <span>Convert to {selectedFormatDef.name}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
