"use client";

import StudioCategoryRail from "@/components/studios/StudioCategoryRail";
import DevToolsWorkspace from "@/components/DevToolsWorkspace";

export default function DevToolsStudio() {
  return (
    <div className="w-full h-full min-h-0 grid grid-cols-1 lg:grid-cols-[220px_1fr] bg-background text-foreground overflow-hidden">
      <StudioCategoryRail activeCategory="developer" />
      <main className="min-w-0 min-h-0 bg-grid-pattern overflow-y-auto studio-scrollbar p-4 lg:p-6">
        <DevToolsWorkspace />
      </main>
    </div>
  );
}
