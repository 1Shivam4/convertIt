"use client";

import DevToolsWorkspace from "@/components/DevToolsWorkspace";

export default function DevToolsStudio() {
  return (
    <div className="w-full h-full min-h-0 flex flex-col bg-background text-foreground overflow-hidden">
      <main className="flex-1 min-w-0 min-h-0 bg-grid-pattern overflow-y-auto studio-scrollbar p-4 lg:p-6">
        <DevToolsWorkspace />
      </main>
    </div>
  );
}
