"use client";

import { X } from "lucide-react";
import { MediaToolOptions } from "./MediaToolOptions";

interface MediaSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFormatName: string;
  isAudioOnlyFile: boolean;
  onApplyAndConvert: () => void;
  convertDisabled?: boolean;
}

export default function MediaSettingsModal({
  isOpen,
  onClose,
  selectedFormatName,
  isAudioOnlyFile,
  onApplyAndConvert,
  convertDisabled = false,
}: MediaSettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-card border border-border rounded-2xl p-5 shadow-2xl space-y-4 text-card-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h3 className="text-sm font-bold text-foreground">
            Settings · {selectedFormatName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto studio-scrollbar pr-1">
          <MediaToolOptions isAudioOnlyFile={isAudioOnlyFile} />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer"
          >
            Done
          </button>
          <button
            type="button"
            disabled={convertDisabled}
            onClick={() => {
              onClose();
              onApplyAndConvert();
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer shadow-sm"
          >
            Apply &amp; Convert
          </button>
        </div>
      </div>
    </div>
  );
}
