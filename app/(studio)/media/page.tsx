import { Metadata } from "next";
import { Suspense } from "react";
import MediaStudio from "@/components/studios/MediaStudio";
import { StudioLoadingFallback } from "@/lib/components/ui/loaders";

export const metadata: Metadata = {
  title: "Audio & Video Studio — Free Media Transcoder & Audio Extractor | ConvertIt",
  description:
    "Convert MP4, WebM, MOV, AVI, MKV, and animated GIF video files. Extract studio-quality MP3, WAV, AAC, FLAC, and OGG audio with live SSE progress streaming and time trimming.",
  keywords: [
    "video converter",
    "video to MP3",
    "MP4 to WebM",
    "MOV to MP4",
    "extract audio from video",
    "compress video",
    "audio converter",
    "WAV to MP3",
    "media studio",
  ],
};

export default function MediaStudioPage() {
  return (
    <div className="w-full h-full min-h-0 flex flex-col bg-background text-foreground overflow-hidden">
      <Suspense fallback={<StudioLoadingFallback label="Loading Media Studio..." accent="indigo" />}>
        <MediaStudio />
      </Suspense>
    </div>
  );
}
