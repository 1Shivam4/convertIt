import { Metadata } from "next";
import { Suspense } from "react";
import DevToolsStudio from "@/components/studios/DevToolsWorkspace";

export const metadata: Metadata = {
  title: "Developer Tools Studio | JSON, YAML, CSV, Base64 & Hash Generator | ConvertIt",
  description:
    "Free online developer utilities: JSON to YAML, YAML to JSON, CSV to JSON, Base64 encoder/decoder, URL encoder/decoder, and SHA-256 / MD5 hash generator.",
  keywords: [
    "developer tools",
    "JSON to YAML",
    "YAML to JSON",
    "CSV to JSON",
    "JSON to CSV",
    "Base64 encoder",
    "Base64 decoder",
    "URL encoder",
    "Hash generator",
  ],
};

export default function DeveloperStudioPage() {
  return (
    <div className="w-full h-full min-h-0 flex flex-col bg-background text-foreground overflow-y-auto studio-scrollbar p-4 md:p-6">
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center bg-background text-muted-foreground">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-red-500 border-t-transparent animate-spin" />
              <p className="text-xs font-mono">Loading Developer Studio...</p>
            </div>
          </div>
        }
      >
        <DevToolsStudio />
      </Suspense>
    </div>
  );
}
