"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import StudioFlowBar from "@/components/studios/StudioFlowBar";
import PDFUploadColumn from "@/components/pdf-convert/PDFUploadColumn";
import PDFOutputColumn from "@/components/pdf-convert/PDFOutputColumn";
import PDFSettingsModal from "@/components/pdf-convert/PDFSettingsModal";
import { usePDFConversionStore } from "@/app/store/usePDFConversionStore";
import { PDF_FORMAT_OPTIONS, PDF_CATEGORIES } from "@/app/utils/vars";
import { pdfConverterSchema, PDFConverterFormValues } from "@/app/lib/schemas/pdfConverterSchema";
import { usePDFConversion } from "@/app/hooks/usePDFConversion";

const PDF_SOURCES = [
  { id: "pdf", name: "PDF Document", hint: ".pdf" },
  { id: "docx", name: "Word (DOCX/DOC)", hint: ".docx, .doc" },
  { id: "xlsx", name: "Excel (XLSX/CSV)", hint: ".xlsx, .csv" },
  { id: "pptx", name: "PowerPoint", hint: ".pptx, .ppt" },
  { id: "images", name: "Images (JPG/PNG)", hint: "Images to PDF" },
  { id: "markup", name: "Markdown / HTML", hint: ".md, .html" },
];

const CONFIG_REQUIRED_PDF_TOOLS = new Set([
  "compress",
  "rotate",
  "pdfa",
  "encrypt",
  "decrypt",
  "watermark",
  "split",
  "images-to-pdf",
  "html-to-pdf",
  "markdown-to-pdf",
  "edit",
  "stamp",
]);

export default function PDFStudio() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toolParam = searchParams.get("tool");

  const { files, file, stage, selectedPages, setSelectedFormatId } = usePDFConversionStore();
  const { convertDocument, isPending } = usePDFConversion();

  const [sourceId, setSourceId] = useState("pdf");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const sourceLabel = useMemo(() => PDF_SOURCES.find((s) => s.id === sourceId)?.name || "PDF Document", [sourceId]);

  const activeFile = file || files[0] || null;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PDFConverterFormValues>({
    resolver: zodResolver(pdfConverterSchema),
    defaultValues: {
      selectedFormatId: toolParam && PDF_FORMAT_OPTIONS.some((f) => f.id === toolParam) ? toolParam : "compress",
      compressionLevel: "recommended",
      compressionPercent: 55,
      rotateAngle: "90",
      pdfaVersion: "PDF/A-1b",
      password: "",
      splitMode: "range",
      splitEveryN: 2,
      splitSpan: "",
      watermarkText: "CONFIDENTIAL",
      htmlContent: "",
      markdownContent: "",
      pageSize: "A4",
      orientation: "portrait",
      margin: "small",
      fit: "contain",
      editOperationsJson: "[]",
      stampOpacity: 0.85,
      stampPosition: "c",
    },
  });

  const selectedFormatId = watch("selectedFormatId");

  useEffect(() => {
    if (toolParam && PDF_FORMAT_OPTIONS.some((f) => f.id === toolParam)) {
      setValue("selectedFormatId", toolParam, { shouldValidate: true });
      setSelectedFormatId(toolParam);
    }
  }, [toolParam, setValue, setSelectedFormatId]);

  useEffect(() => {
    if (selectedPages.length > 0 && selectedFormatId === "split") {
      setValue("splitSpan", selectedPages.map((p) => p + 1).join(", "), { shouldValidate: true });
    }
  }, [selectedPages, selectedFormatId, setValue]);

  // Auto-populate HTML / Markdown source from uploaded .html or .md file
  useEffect(() => {
    if (!activeFile) return;
    if (selectedFormatId === "html-to-pdf" && /\.(html?|txt)$/i.test(activeFile.name)) {
      activeFile.text().then((txt) => {
        if (txt) setValue("htmlContent", txt, { shouldValidate: true });
      }).catch(() => {});
    } else if (selectedFormatId === "markdown-to-pdf" && /\.(md|markdown|txt)$/i.test(activeFile.name)) {
      activeFile.text().then((txt) => {
        if (txt) setValue("markdownContent", txt, { shouldValidate: true });
      }).catch(() => {});
    }
  }, [activeFile, selectedFormatId, setValue]);

  const targetFormat = useMemo(
    () => PDF_FORMAT_OPTIONS.find((f) => f.id === selectedFormatId) || PDF_FORMAT_OPTIONS[0],
    [selectedFormatId],
  );

  const totalBytes = useMemo(() => {
    const all = files.length > 0 ? files : file ? [file] : [];
    return all.reduce((sum, f) => sum + f.size, 0);
  }, [files, file]);

  const totalSizeMB = useMemo(() => (totalBytes / (1024 * 1024)).toFixed(2), [totalBytes]);

  const docCount = files.length > 0 ? files.length : file ? 1 : 0;

  const handleSelectTarget = useCallback(
    (fmtId: string) => {
      setValue("selectedFormatId", fmtId, { shouldValidate: true });
      setSelectedFormatId(fmtId);
      if (fmtId === "images-to-pdf") setSourceId("images");
      else if (fmtId === "html-to-pdf" || fmtId === "markdown-to-pdf") setSourceId("markup");
      else if (fmtId === "pdf" && sourceId === "pdf") setSourceId("docx");
      router.replace(`/pdf?tool=${fmtId}`, { scroll: false });
    },
    [setValue, setSelectedFormatId, router, sourceId],
  );

  const handleSelectSource = useCallback(
    (srcId: string) => {
      setSourceId(srcId);
      if (srcId === "images") handleSelectTarget("images-to-pdf");
      else if (srcId === "docx" || srcId === "xlsx" || srcId === "pptx") {
        handleSelectTarget("pdf");
      }
    },
    [handleSelectTarget],
  );

  const triggerConvert = useCallback(() => {
    void handleSubmit((values) => convertDocument(values))();
  }, [handleSubmit, convertDocument]);

  const needsConfig = CONFIG_REQUIRED_PDF_TOOLS.has(selectedFormatId);
  const showOutputView = stage === "converting" || stage === "completed" || stage === "error";

  const handleSmartConvert = useCallback(() => {
    if (needsConfig) {
      setSettingsOpen(true);
      return;
    }
    triggerConvert();
  }, [needsConfig, triggerConvert]);

  return (
    <div className="w-full h-full min-h-0 flex flex-col p-4 lg:p-5 bg-background text-foreground overflow-y-auto lg:overflow-hidden">
      {/* Single-Screen Full-Width Workspace */}
      <main className="min-w-0 min-h-0 flex-1 flex flex-col gap-4 lg:h-full">
        <StudioFlowBar
          sourceLabel={sourceLabel}
          sourceOptions={PDF_SOURCES}
          onSelectSource={handleSelectSource}
          targetOptions={PDF_FORMAT_OPTIONS}
          selectedTargetId={selectedFormatId}
          onSelectTarget={handleSelectTarget}
          categories={[...PDF_CATEGORIES]}
          showSettingsButton={needsConfig}
          onOpenSettings={() => setSettingsOpen(true)}
          onConvert={handleSmartConvert}
          isConverting={isPending}
          convertDisabled={!activeFile && selectedFormatId !== "html-to-pdf" && selectedFormatId !== "markdown-to-pdf"}
          convertLabel="Convert"
          accent="red"
        />

        {/* Single-Screen Canvas: Upload/Queue OR Converting/Result/Error */}
        <div className="flex-1 min-h-[380px] lg:min-h-0">
          {showOutputView ? (
            <PDFOutputColumn onRetry={triggerConvert} />
          ) : (
            <PDFUploadColumn
              sourceId={sourceId}
              onConvert={handleSmartConvert}
              selectedFormatName={targetFormat.name}
            />
          )}
        </div>
      </main>

      <PDFSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        selectedFormatId={selectedFormatId}
        selectedFormatName={targetFormat.name}
        activeFile={activeFile}
        totalSizeBytes={totalBytes}
        register={register}
        setValue={setValue}
        watch={watch}
        errors={errors}
        onApplyAndConvert={() => {
          setSettingsOpen(false);
          triggerConvert();
        }}
      />
    </div>
  );
}
