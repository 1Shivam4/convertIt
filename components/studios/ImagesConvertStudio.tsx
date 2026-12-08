"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import UploadColumn from "@/components/images-convert/UploadColumn";
import OutputColumn from "@/components/images-convert/OutputColumn";
import ImageSettingsModal from "@/components/images-convert/ImageSettingsModal";
import StudioFlowBar, { FlowOption } from "@/components/studios/StudioFlowBar";
import { useImageConversionStore } from "@/app/store/useImageConversionStore";
import {
  imageConverterSchema,
  ImageConverterFormValues,
} from "@/app/lib/schemas/imageConverterSchema";
import { useImageConversion } from "@/app/hooks/useImageConversion";
import { IMAGE_FORMAT_OPTIONS } from "@/app/utils/vars";

const IMAGE_SOURCE_OPTIONS = [
  { id: "all", name: "Source Images", hint: "JPG, PNG, WEBP, HEIC, SVG" },
];

const IMAGE_FLOW_CATEGORIES = [
  { id: "all", label: "All Formats" },
  { id: "raster", label: "Raster" },
  { id: "vector", label: "Vector" },
  { id: "tools", label: "Favicon" },
];

const VALID_IMAGE_FORMATS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "avif",
  "gif",
  "tiff",
  "bmp",
  "ico",
  "svg",
  "heic",
  "heif",
]);

export default function ImagesConvertStudio() {
  const {
    files,
    selectedFormatId,
    setSelectedFormatId,
    quality,
    width,
    height,
    fitMode,
    rotateAngle,
    flipHorizontal,
    flipVertical,
    grayscale,
    stripExif,
    useBackgroundColor,
    backgroundColor,
  } = useImageConversionStore();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const searchParams = useSearchParams();
  const toolParam = searchParams.get("tool");

  useEffect(() => {
    if (!toolParam) return;
    const normalized = toolParam.toLowerCase();
    if (normalized === "compress-image") {
      setIsSettingsOpen(true);
      return;
    }
    if (VALID_IMAGE_FORMATS.has(normalized)) {
      setSelectedFormatId(normalized);
    }
  }, [toolParam, setSelectedFormatId]);

  const { convertImages, isPending } = useImageConversion();

  const { handleSubmit } = useForm<ImageConverterFormValues>({
    resolver: zodResolver(imageConverterSchema),
    values: {
      selectedFormatId,
      quality,
      width,
      height,
      fitMode,
      rotateAngle,
      flipHorizontal,
      flipVertical,
      grayscale,
      stripExif,
      backgroundColor: useBackgroundColor ? backgroundColor : undefined,
    },
  });

  const onSubmit: SubmitHandler<ImageConverterFormValues> = useCallback(
    (values) => {
      convertImages(values);
    },
    [convertImages]
  );

  const triggerConvert = useCallback(() => {
    handleSubmit(onSubmit)();
  }, [handleSubmit, onSubmit]);

  const targetOptions: FlowOption[] = useMemo(
    () =>
      IMAGE_FORMAT_OPTIONS.filter((opt) => VALID_IMAGE_FORMATS.has(opt.id)).map(
        (opt) => ({
          id: opt.id,
          name: opt.name,
          extension: opt.extension,
          category: opt.category,
          description: opt.description,
        })
      ),
    []
  );

  const selectedFormatName = useMemo(
    () =>
      targetOptions.find((f) => f.id === selectedFormatId)?.name ??
      selectedFormatId.toUpperCase(),
    [targetOptions, selectedFormatId]
  );

  const totalSizeMB = useMemo(() => {
    const bytes = files.reduce((sum, f) => sum + f.size, 0);
    return (bytes / (1024 * 1024)).toFixed(2);
  }, [files]);

  return (
    <div className="w-full h-full min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_340px] bg-background text-foreground overflow-y-auto lg:overflow-hidden">
      {/* Main Images Workspace (Full Width) */}
      <main className="min-w-0 min-h-0 flex flex-col bg-grid-pattern lg:overflow-hidden p-4 lg:p-6 gap-4">
        {/* Compact Header */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground">
              Images Conversion
            </h1>
            <p className="text-xs text-muted-foreground">
              Batch convert, resize, compress, and strip EXIF metadata across 12 image formats.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-card border border-border font-mono text-[11px] text-foreground tabular-nums">
              {files.length} {files.length === 1 ? "IMAGE" : "IMAGES"}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {totalSizeMB} MB · Q{quality}%
            </span>
          </div>
        </header>

        {/* Source -> Target Searchable Dropdown + Settings + Convert Bar */}
        <StudioFlowBar
          sourceLabel="Source Images"
          sourceOptions={IMAGE_SOURCE_OPTIONS}
          targetOptions={targetOptions}
          selectedTargetId={selectedFormatId}
          onSelectTarget={setSelectedFormatId}
          categories={IMAGE_FLOW_CATEGORIES}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onConvert={triggerConvert}
          isConverting={isPending}
          convertDisabled={files.length === 0 || isPending}
          convertLabel="Convert"
          accent="red"
        />

        {/* Expanded Full-Width Upload / Queue Area */}
        <div className="flex-1 min-h-[360px] lg:min-h-0">
          <UploadColumn />
        </div>
      </main>

      {/* Full-Height Right Output Panel */}
      <aside
        aria-label="Output Section"
        className="min-h-[340px] lg:h-full lg:min-h-0 border-t lg:border-t-0 lg:border-l border-border bg-card/40 p-4 flex flex-col"
      >
        <OutputColumn />
      </aside>

      {/* Pop-up Settings Modal */}
      <ImageSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        selectedFormatName={selectedFormatName}
        onApplyAndConvert={triggerConvert}
        convertDisabled={files.length === 0 || isPending}
      />
    </div>
  );
}
