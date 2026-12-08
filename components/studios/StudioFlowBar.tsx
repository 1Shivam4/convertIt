"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { ArrowRight, ChevronDown, Search, Settings, Zap } from "lucide-react";
import { ButtonLoader } from "@/lib/components/ui/loaders";

export interface FlowOption {
  id: string;
  name: string;
  extension: string;
  category?: string;
  description?: string;
}

interface StudioFlowBarProps {
  sourceLabel: string;
  sourceOptions: Array<{ id: string; name: string; hint?: string }>;
  onSelectSource?: (id: string) => void;
  targetOptions: FlowOption[];
  selectedTargetId: string;
  onSelectTarget: (id: string) => void;
  categories?: Array<{ id: string; label: string }>;
  showSettingsButton?: boolean;
  onOpenSettings: () => void;
  onConvert: () => void;
  isConverting: boolean;
  convertDisabled?: boolean;
  convertLabel?: string;
  accent?: "red" | "indigo";
}

export default function StudioFlowBar({
  sourceLabel,
  sourceOptions,
  onSelectSource,
  targetOptions,
  selectedTargetId,
  onSelectTarget,
  categories,
  showSettingsButton = true,
  onOpenSettings,
  onConvert,
  isConverting,
  convertDisabled = false,
  convertLabel = "Convert",
  accent = "red",
}: StudioFlowBarProps) {
  const [openMenu, setOpenMenu] = useState<"source" | "target" | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const selectedTarget = useMemo(
    () => targetOptions.find((t) => t.id === selectedTargetId) || targetOptions[0],
    [targetOptions, selectedTargetId]
  );

  const filteredTargets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return targetOptions.filter((item) => {
      if (activeCategory !== "all" && item.category && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.extension.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [targetOptions, activeCategory, searchQuery]);

  const toggleMenu = useCallback((menu: "source" | "target") => {
    setSearchQuery("");
    setOpenMenu((prev) => (prev === menu ? null : menu));
  }, []);

  const handlePickTarget = useCallback(
    (id: string) => {
      onSelectTarget(id);
      setOpenMenu(null);
    },
    [onSelectTarget]
  );

  const accentBg = accent === "indigo" ? "bg-indigo-600 hover:bg-indigo-500" : "bg-red-600 hover:bg-red-500";
  const accentSoft = accent === "indigo" ? "bg-indigo-500/10 text-indigo-500" : "bg-red-500/10 text-red-500";
  const accentPill = accent === "indigo" ? "bg-indigo-600 text-white border-indigo-600" : "bg-red-600 text-white border-red-600";

  return (
    <div
      ref={containerRef}
      className={`bg-card border border-border rounded-2xl p-2.5 sm:p-3 grid grid-cols-1 ${
        showSettingsButton ? "lg:grid-cols-[1fr_auto_1.25fr_auto_auto]" : "lg:grid-cols-[1fr_auto_1.25fr_auto]"
      } items-center gap-2.5 shrink-0 relative z-30`}
    >
      {/* Source Picker */}
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleMenu("source")}
          className="w-full bg-muted/50 hover:bg-muted border border-transparent hover:border-border rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Source
            </span>
            <span className="block text-xs font-semibold text-foreground truncate">{sourceLabel}</span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        </button>

        {openMenu === "source" && (
          <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 bg-popover border border-border rounded-xl shadow-xl p-2.5 space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto studio-scrollbar">
              {sourceOptions.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => {
                    onSelectSource?.(src.id);
                    setOpenMenu(null);
                  }}
                  className="p-2 rounded-lg border border-border bg-background hover:bg-accent text-left cursor-pointer"
                >
                  <span className="block text-xs font-semibold text-foreground">{src.name}</span>
                  {src.hint && <span className="block text-[10px] text-muted-foreground">{src.hint}</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="hidden lg:flex items-center justify-center px-1 text-muted-foreground">
        <ArrowRight className="w-4 h-4" />
      </div>

      {/* Searchable Target / Tool Picker */}
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleMenu("target")}
          className="w-full bg-muted/50 hover:bg-muted border border-transparent hover:border-border rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Target / Tool
            </span>
            <span className="block text-xs font-semibold text-foreground truncate">
              {selectedTarget?.name || selectedTargetId}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${accentSoft}`}>
              {selectedTarget?.extension.replace(".", "") || "OUT"}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
        </button>

        {openMenu === "target" && (
          <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 bg-popover border border-border rounded-xl shadow-2xl p-3 space-y-2.5 min-w-[280px]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search formats or tools..."
                autoFocus
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500"
              />
            </div>

            {categories && categories.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                      activeCategory === cat.id
                        ? accentPill
                        : "bg-muted text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto studio-scrollbar">
              {filteredTargets.map((item) => {
                const isSelected = item.id === selectedTargetId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePickTarget(item.id)}
                    className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-red-500 bg-red-500/10"
                        : "border-border bg-background hover:bg-accent"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-foreground truncate">{item.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground uppercase shrink-0">
                        {item.extension}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{item.description}</p>
                    )}
                  </button>
                );
              })}
              {filteredTargets.length === 0 && (
                <p className="col-span-2 text-xs text-muted-foreground text-center py-4">
                  No matching tools found.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Settings Modal Trigger (hidden for zero-config 1A tools) */}
      {showSettingsButton && (
        <button
          type="button"
          onClick={onOpenSettings}
          title="Tool Settings"
          className="h-10 px-3 rounded-xl border border-border bg-card hover:bg-accent text-foreground text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4 text-muted-foreground" />
          <span className="lg:hidden xl:inline">Settings</span>
        </button>
      )}

      {/* Primary Convert CTA */}
      <button
        type="button"
        onClick={onConvert}
        disabled={isConverting || convertDisabled}
        className={`h-10 px-4 rounded-xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${accentBg}`}
      >
        {isConverting ? (
          <ButtonLoader label="Processing..." />
        ) : (
          <>
            <Zap className="w-3.5 h-3.5 fill-white" />
            <span>{convertLabel}</span>
          </>
        )}
      </button>
    </div>
  );
}
