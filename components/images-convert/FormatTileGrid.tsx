"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { useImageConversionStore } from "@/app/store/useImageConversionStore";

const TARGET_FORMATS = [
  { id: "jpg", label: "JPG", badge: "JPG", color: "text-red-500 bg-red-500/15 border-red-500/30" },
  { id: "jpeg", label: "JPEG", badge: "JPEG", color: "text-amber-500 bg-amber-500/15 border-amber-500/30" },
  { id: "png", label: "PNG", badge: "PNG", color: "text-purple-500 bg-purple-500/15 border-purple-500/30" },
  { id: "webp", label: "WEBP", badge: "WEBP", color: "text-emerald-500 bg-emerald-500/15 border-emerald-500/30" },
  { id: "avif", label: "AVIF", badge: "AVIF", color: "text-rose-500 bg-rose-500/15 border-rose-500/30" },
  { id: "gif", label: "GIF", badge: "GIF", color: "text-pink-500 bg-pink-500/15 border-pink-500/30" },
  { id: "tiff", label: "TIFF", badge: "TIFF", color: "text-cyan-500 bg-cyan-500/15 border-cyan-500/30" },
  { id: "bmp", label: "BMP", badge: "BMP", color: "text-blue-500 bg-blue-500/15 border-blue-500/30" },
  { id: "ico", label: "ICO", badge: "ICO", color: "text-yellow-500 bg-yellow-500/15 border-yellow-500/30" },
  { id: "svg", label: "SVG", badge: "SVG", color: "text-orange-500 bg-orange-500/15 border-orange-500/30" },
  { id: "heic", label: "HEIC", badge: "HEIC", color: "text-indigo-500 bg-indigo-500/15 border-indigo-500/30" },
  { id: "heif", label: "HEIF", badge: "HEIF", color: "text-teal-500 bg-teal-500/15 border-teal-500/30" },
];

export default function FormatTileGrid() {
  const router = useRouter();
  const { selectedFormatId, setSelectedFormatId } = useImageConversionStore();

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedFormatId(id);
      router.replace(`/images-convert?tool=${id}`, { scroll: false });
    },
    [setSelectedFormatId, router]
  );

  return (
    <div className="space-y-2.5">
      <label className="studio-label block">Target Format</label>
      <div className="grid grid-cols-4 gap-2">
        {TARGET_FORMATS.map((fmt) => {
          const isSelected = selectedFormatId === fmt.id;
          return (
            <button
              key={fmt.id}
              type="button"
              onClick={() => handleSelect(fmt.id)}
              className={`studio-format-tile p-2.5 flex flex-col items-center justify-center text-center relative ${
                isSelected ? "selected" : ""
              }`}
            >
              {isSelected && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center">
                  <Check className="w-2.5 h-2.5" />
                </span>
              )}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-1.5 border ${fmt.color}`}>
                <span className="text-[10px] font-bold font-mono">{fmt.badge}</span>
              </div>
              <span className="text-[11px] font-semibold text-foreground uppercase tracking-tight">
                {fmt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
