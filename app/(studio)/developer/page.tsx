import { Metadata } from "next";
import { Suspense } from "react";
import DevToolsStudio from "@/components/studios/DevToolsWorkspace";
import { StudioLoadingFallback } from "@/lib/components/ui/loaders";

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
    <div className="w-full h-full min-h-0 flex flex-col bg-background text-foreground overflow-hidden">
      <Suspense fallback={<StudioLoadingFallback label="Loading Developer Studio..." accent="red" />}>
        <DevToolsStudio />
      </Suspense>
    </div>
  );
}
