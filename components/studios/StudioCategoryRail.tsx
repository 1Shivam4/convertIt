"use client";

import Link from "next/link";
import { Image as ImageIcon, Film, Music, FileText, Terminal, Layers } from "lucide-react";

export type StudioCategory = "images" | "video" | "audio" | "documents" | "developer";

interface StudioCategoryRailProps {
  activeCategory: StudioCategory;
}

const RAIL_ITEMS: Array<{
  id: StudioCategory;
  label: string;
  href: string;
  icon: typeof FileText;
}> = [
  { id: "images", label: "Images", href: "/images-convert", icon: ImageIcon },
  { id: "video", label: "Video", href: "/media?tool=mp4", icon: Film },
  { id: "audio", label: "Audio", href: "/media?tool=mp3", icon: Music },
  { id: "documents", label: "Documents", href: "/pdf", icon: FileText },
  { id: "developer", label: "Developer", href: "/developer", icon: Terminal },
];

export default function StudioCategoryRail({ activeCategory }: StudioCategoryRailProps) {
  return (
    <aside className="bg-card/60 border-b lg:border-b-0 lg:border-r border-border p-3 lg:p-4 flex flex-col justify-between gap-4 shrink-0">
      <div className="flex flex-col gap-3">
        <span className="hidden lg:block px-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          Studios
        </span>
        <nav aria-label="Conversion categories" className="flex lg:flex-col gap-1.5 overflow-x-auto studio-scrollbar">
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeCategory;
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                  isActive
                    ? "bg-red-600 text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:flex flex-col gap-1.5 p-3 rounded-xl bg-muted/40 border border-border">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Layers className="w-3.5 h-3.5 text-red-500" />
          <span>Batch Mode</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          One target format or operation applied across queued files.
        </p>
      </div>
    </aside>
  );
}
