"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Film, Music } from "lucide-react";
import { MediaDropzone } from "@/components/media-converter/MediaDropzone";
import { MediaConvertButton } from "@/components/media-converter/MediaConvertButton";
import MediaSettingsModal from "@/components/media-converter/MediaSettingsModal";
import StudioFlowBar, { FlowOption } from "@/components/studios/StudioFlowBar";
import { useMediaConversionStore } from "@/app/store/useMediaConversionStore";
import { useConverterStore } from "@/app/store/useFileDetectionStore";
import { useMediaConversion } from "@/app/hooks/useMediaConversion";
import { MEDIA_FORMAT_OPTIONS } from "@/app/utils/vars";

const AUDIO_IDS = new Set(["mp3", "wav", "aac", "flac", "ogg"]);

const MEDIA_SOURCE_OPTIONS = [
  { id: "all", name: "Source Media", hint: "MP4, MOV, MKV, MP3, WAV" },
];

const MEDIA_FLOW_CATEGORIES = [
  { id: "all", label: "All Media" },
  { id: "video", label: "Video" },
  { id: "audio", label: "Audio" },
  { id: "tools", label: "Tools & GIF" },
];

export default function MediaStudio() {
  const { file, setFile, reset } = useConverterStore();
  const {
    selectedFormatId,
    setSelectedFormatId,
    resolution,
    audioBitrate,
    resetOptions,
  } = useMediaConversionStore();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const searchParams = useSearchParams();
  const toolParam = searchParams.get("tool");

  useEffect(() => {
    if (!toolParam) return;
    const normalized = toolParam.toLowerCase();
    const matched = MEDIA_FORMAT_OPTIONS.find(
      (f) => f.id.toLowerCase() === normalized
    );
    if (matched) {
      setSelectedFormatId(matched.id);
    }
  }, [toolParam, setSelectedFormatId]);

  const conversion = useMediaConversion();
  const { convertMedia, isProcessing } = conversion;

  const handleRemoveFile = useCallback(() => {
    reset();
    resetOptions();
  }, [reset, resetOptions]);

  const handleConvert = useCallback(() => {
    if (!file) return;
    convertMedia(file);
  }, [file, convertMedia]);

  const isAudioOnlyFile = useMemo(
    () =>
      Boolean(
        file?.type.startsWith("audio/") ||
          (file?.name &&
            /\.(mp3|wav|aac|flac|ogg|m4a|wma|opus)$/i.test(file.name))
      ),
    [file]
  );

  const isAudioTarget = useMemo(
    () => isAudioOnlyFile || AUDIO_IDS.has(selectedFormatId.toLowerCase()),
    [isAudioOnlyFile, selectedFormatId]
  );

  const targetOptions: FlowOption[] = useMemo(() => {
    const list = isAudioOnlyFile
      ? MEDIA_FORMAT_OPTIONS.filter((f) => AUDIO_IDS.has(f.id))
      : MEDIA_FORMAT_OPTIONS;
    return list.map((opt) => ({
      id: opt.id,
      name: opt.name,
      extension: opt.extension,
      category: opt.category,
      description: opt.description,
    }));
  }, [isAudioOnlyFile]);

  const selectedFormatName = useMemo(
    () =>
      targetOptions.find((f) => f.id === selectedFormatId)?.name ??
      selectedFormatId.toUpperCase(),
    [targetOptions, selectedFormatId]
  );

  const fileSizeMB = useMemo(
    () => (file ? (file.size / (1024 * 1024)).toFixed(2) : "0.00"),
    [file]
  );

  return (
    <div className="w-full h-full min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_340px] bg-background text-foreground overflow-y-auto lg:overflow-hidden">
      {/* Main Media Workspace (Full Width) */}
      <main className="min-w-0 min-h-0 flex flex-col bg-grid-pattern lg:overflow-hidden p-4 lg:p-6 gap-4">
        {/* Compact Header */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              {isAudioTarget ? (
                <Music className="w-4 h-4 text-indigo-500" />
              ) : (
                <Film className="w-4 h-4 text-indigo-500" />
              )}
              <span>
                {isAudioTarget ? "Audio Conversion" : "Video & Media Conversion"}
              </span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Transcode video, extract studio audio, trim timelines, and adjust bitrates via FFmpeg.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-card border border-border font-mono text-[11px] text-foreground tabular-nums">
              {file ? "1 FILE" : "0 FILES"}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {fileSizeMB} MB · {isAudioTarget ? audioBitrate : resolution}
            </span>
          </div>
        </header>

        {/* Source -> Target Searchable Dropdown + Settings + Convert Bar */}
        <StudioFlowBar
          sourceLabel="Source Media"
          sourceOptions={MEDIA_SOURCE_OPTIONS}
          targetOptions={targetOptions}
          selectedTargetId={selectedFormatId}
          onSelectTarget={setSelectedFormatId}
          categories={isAudioOnlyFile ? undefined : MEDIA_FLOW_CATEGORIES}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onConvert={handleConvert}
          isConverting={isProcessing}
          convertDisabled={!file || isProcessing}
          convertLabel="Convert"
          accent="indigo"
        />

        {/* Expanded Dropzone Area */}
        <div className="flex-1 min-h-[340px] lg:min-h-0 flex flex-col">
          <MediaDropzone
            file={file}
            onFileSelect={setFile}
            onRemoveFile={handleRemoveFile}
            isAudioOnly={isAudioOnlyFile}
            disabled={isProcessing}
          />
        </div>
      </main>

      {/* Full-Height Right Output Panel */}
      <aside
        aria-label="Output Section"
        className="min-h-[300px] lg:h-full lg:min-h-0 border-t lg:border-t-0 lg:border-l border-border bg-card/40 p-4 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-border shrink-0">
          <h2 className="text-sm font-bold tracking-tight text-foreground">
            OUTPUT SECTION
          </h2>
          <span className="font-mono text-[11px] text-indigo-500">
            {isProcessing ? "CONVERTING" : file ? "READY" : "WAITING"}
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto studio-scrollbar">
          <MediaConvertButton file={file} conversion={conversion} />
        </div>
      </aside>

      {/* Pop-up Settings Modal */}
      <MediaSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        selectedFormatName={selectedFormatName}
        isAudioOnlyFile={isAudioOnlyFile}
        onApplyAndConvert={handleConvert}
        convertDisabled={!file || isProcessing}
      />
    </div>
  );
}
