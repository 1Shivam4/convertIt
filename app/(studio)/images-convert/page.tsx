import { Metadata } from "next";
import { Suspense } from "react";
import ImagesConvertStudio from "@/components/studios/ImagesConvertStudio";

export const metadata: Metadata = {
  title: "Image Converter Studio — Batch Convert & Optimize Images | ConvertIt",
  description:
    "Fast, secure batch image converter. Convert JPG, PNG, WebP, AVIF, GIF, TIFF, BMP with quality tuning, resizing, and EXIF privacy stripping.",
  keywords: [
    "image converter",
    "batch image converter",
    "JPG to PNG",
    "PNG to WebP",
    "AVIF converter",
    "compress image",
  ],
};

export default function ImagesConvertPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full h-full flex items-center justify-center bg-background text-muted-foreground">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-red-500 border-t-transparent animate-spin" />
            <p className="text-xs font-mono">Loading Image Studio...</p>
          </div>
        </div>
      }
    >
      <ImagesConvertStudio />
    </Suspense>
  );
}
