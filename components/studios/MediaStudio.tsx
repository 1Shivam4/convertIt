"use client";

import { useMemo, useCallback } from "react";
import { ArrowRight, FolderOpen, FileOutput, Film, Music } from "lucide-react";
import StudioCategoryRail from "@/components/studios/StudioCategoryRail";
import { MediaDropzone } from "@/components/media-converter/MediaDropzone";
import { MediaFormatSelector } from "@/components/media-converter/MediaFormatSelector";
import { MediaToolOptions } from "@/components/media-converter/MediaToolOptions";
import { MediaConvertButton } from "@/components/media-converter/MediaConvertButton";
import { useMediaConversionStore } from "@/app/store/useMediaConversionStore";
import { useConverterStore } from "@/app/store/useFileDetectionStore";

const AUDIO_IDS = new Set(["mp3", "wav", "aac", "flac", "ogg"]);

export default function MediaStudio() {
  const { file, setFile, reset } = useConverterStore();
  const { selectedFormatId, resolution, audioBitrate, resetOptions } = useMediaConversionStore();

  const handleRemoveFile = useCallback(() => {
    reset();
    resetOptions();
  }, [reset, resetOptions]);

  const isAudioOnlyFile = useMemo(
    () =>
      Boolean(
        file?.type.startsWith("audio/") ||
          (file?.name && /\.(mp3|wav|aac|flac|ogg|m4a|wma|opus)$/i.test(file.name))
      ),
    [file]
  );

  const isAudioTarget = useMemo(
    () => isAudioOnlyFile || AUDIO_IDS.has(selectedFormatId.toLowerCase()),
    [isAudioOnlyFile, selectedFormatId]
  );

  const fileSizeMB = useMemo(
    () => (file ? (file.size / (1024 * 1024)).toFixed(2) : "0.00"),
    [file]
  );

  return (
    <div className="w-full h-full min-h-0 grid grid-cols-1 lg:grid-cols-[220px_1fr_320px] bg-background text-foreground overflow-hidden">
      {/* Zone 1: Left Navigation Rail (Stitch Video / Audio Conversion) */}
      <StudioCategoryRail activeCategory={isAudioTarget ? "audio" : "video"} />

      {/* Zone 2: Main Media Workspace */}
      <main className="min-w-0 min-h-0 flex flex-col bg-grid-pattern overflow-y-auto studio-scrollbar p-4 lg:p-5 gap-4">
        {/* Stitch Header + Format Flow Banner */}
        <header className="shrink-0 flex flex-col gap-3 pb-3 border-b border-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                {isAudioTarget ? (
                  <Music className="w-5 h-5 text-indigo-500" />
                ) : (
                  <Film className="w-5 h-5 text-indigo-500" />
                )}
                <span>{isAudioTarget ? "Audio Conversion" : "Video & Media Conversion"}</span>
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
                {fileSizeMB} MB total
              </span>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl p-3 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="bg-muted/40 border border-border rounded-lg px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="text-xs font-semibold text-foreground">Source Media</span>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">MP4, MOV, MKV, MP3, WAV</span>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
              <span className="text-[11px] font-medium">Converted To</span>
              <ArrowRight className="w-4 h-4 text-indigo-500" />
            </div>

            <div className="bg-muted/40 border border-border rounded-lg px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileOutput className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="text-xs font-semibold text-foreground">Output Format</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px] text-muted-foreground">
                  {isAudioTarget ? audioBitrate : resolution}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white font-mono text-[10px] font-bold uppercase shrink-0">
                  {selectedFormatId}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Upload Dropzone */}
        <MediaDropzone
          file={file}
          onFileSelect={setFile}
          onRemoveFile={handleRemoveFile}
          isAudioOnly={isAudioOnlyFile}
        />

        {/* Format Selector + Encoding Options */}
        <section className="bg-card border border-border rounded-2xl overflow-hidden text-card-foreground">
          <div className="px-5 py-3.5 border-b border-border flex items-center gap-3">
            <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
              2
            </div>
            <span className="text-sm font-semibold text-foreground">
              {isAudioOnlyFile ? "Choose Output Format" : "Choose Output Format & Settings"}
            </span>
          </div>
          <div className="p-5">
            <MediaFormatSelector isAudioOnly={isAudioOnlyFile} />
          </div>
          <div className="border-t border-border p-5">
            <MediaToolOptions isAudioOnlyFile={isAudioOnlyFile} />
          </div>
        </section>
      </main>

      {/* Zone 3: Right Output & Transcode Sidebar */}
      <aside aria-label="Output Section" className="min-h-[280px] lg:h-full min-h-0 border-t lg:border-t-0 lg:border-l border-border bg-card/40 p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h2 className="text-sm font-bold tracking-tight text-foreground">OUTPUT SECTION</h2>
          <span className="font-mono text-[11px] text-indigo-500">
            {file ? "READY" : "WAITING"}
          </span>
        </div>
        <MediaConvertButton file={file} />
      </aside>
    </div>
  );
}
