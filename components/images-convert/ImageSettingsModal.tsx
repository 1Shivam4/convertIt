"use client";

import { useState } from "react";
import { X, Sliders, Wrench, Palette } from "lucide-react";
import FormatTabContent from "./FormatTabContent";
import ToolsTabContent from "./ToolsTabContent";
import AdjustmentsTabContent from "./AdjustmentsTabContent";

interface ImageSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFormatName: string;
  onApplyAndConvert: () => void;
  convertDisabled?: boolean;
}

type ImageSettingsTab = "format" | "tools" | "adjustments";

export default function ImageSettingsModal({
  isOpen,
  onClose,
  selectedFormatName,
  onApplyAndConvert,
  convertDisabled = false,
}: ImageSettingsModalProps) {
  const [activeTab, setActiveTab] = useState<ImageSettingsTab>("format");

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

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border">
          <button
            type="button"
            onClick={() => setActiveTab("format")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "format"
                ? "bg-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Quality</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("tools")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "tools"
                ? "bg-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Resize &amp; Rotate</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("adjustments")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "adjustments"
                ? "bg-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Adjustments</span>
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto studio-scrollbar pr-1">
          {activeTab === "format" && <FormatTabContent />}
          {activeTab === "tools" && <ToolsTabContent />}
          {activeTab === "adjustments" && <AdjustmentsTabContent />}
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
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer shadow-sm"
          >
            Apply &amp; Convert
          </button>
        </div>
      </div>
    </div>
  );
}
