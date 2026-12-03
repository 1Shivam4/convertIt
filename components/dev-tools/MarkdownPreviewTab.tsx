"use client";

import { useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Share2, FileText } from "lucide-react";
import { toast } from "sonner";
import { markdownSchema, MarkdownFormValues } from "@/app/lib/schemas/devToolsSchema";
import { useMarkdownApi } from "@/app/hooks/useDevToolsApi";
import { useDebounce } from "@/app/hooks/useDebounce";
import { triggerBrowserDownload } from "@/app/lib/utils/download";
import { ButtonLoader, SpinnerLoader } from "@/lib/components/ui/loaders";

const SAMPLE_MD = `# ConvertIt Markdown Studio

Write **GFM Markdown** on the left and preview sanitized HTML on the right.

## Key Capabilities
- [x] XSS-safe HTML sanitization
- [x] Automatic Table of Contents
- [x] One-click PDF Export

| Engine | Speed | Status |
| --- | --- | --- |
| Goldmark | Sub-ms | Ready |
| Gotenberg | Print PDF | Ready |
`;

export default function MarkdownPreviewTab() {
  const { register, watch, setValue } = useForm<MarkdownFormValues>({
    resolver: zodResolver(markdownSchema),
    defaultValues: {
      title: "ConvertIt Document",
      markdown: SAMPLE_MD,
      sanitize: true,
    },
  });

  const markdown = watch("markdown");
  const title = watch("title");
  const sanitize = watch("sanitize");
  const debouncedMarkdown = useDebounce(markdown, 300);

  const { renderMutation, exportPdfMutation, saveSnippetMutation } = useMarkdownApi();

  useEffect(() => {
    if (!debouncedMarkdown.trim()) return;
    renderMutation.mutate({ markdown: debouncedMarkdown, title, sanitize });
  }, [debouncedMarkdown, sanitize]);

  const handleExportPdf = useCallback(() => {
    exportPdfMutation.mutate(
      { markdown, title },
      {
        onSuccess: (blob) => {
          const url = URL.createObjectURL(blob);
          triggerBrowserDownload(url, "markdown-export.pdf");
          URL.revokeObjectURL(url);
          toast.success("Exported PDF!");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  }, [exportPdfMutation, markdown, title]);

  const handleShare = useCallback(() => {
    saveSnippetMutation.mutate(
      { title, content: markdown },
      {
        onSuccess: (data) => {
          const link = `${window.location.origin}/developer?tool=markdown&slug=${data.slug}`;
          void navigator.clipboard.writeText(link);
          toast.success(`Saved snippet (${data.slug}) & copied link!`);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  }, [saveSnippetMutation, title, markdown]);

  const rendered = renderMutation.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-red-500" />
          <input
            type="text"
            {...register("title")}
            placeholder="Document title..."
            className="bg-background border border-border rounded-lg px-2.5 py-1 text-xs font-semibold text-foreground"
          />
          {rendered && (
            <span className="font-mono text-[11px] text-muted-foreground">
              {rendered.stats.words} words · {rendered.stats.readingTimeMin} min read
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setValue("markdown", SAMPLE_MD)}
            className="px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-medium text-foreground cursor-pointer"
          >
            Sample
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={saveSnippetMutation.isPending || !markdown.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-medium text-foreground cursor-pointer disabled:opacity-50"
          >
            {saveSnippetMutation.isPending ? <ButtonLoader label="Saving..." /> : <><Share2 className="w-3.5 h-3.5" /> Share</>}
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportPdfMutation.isPending || !markdown.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {exportPdfMutation.isPending ? <ButtonLoader label="Exporting..." /> : <><Download className="w-3.5 h-3.5" /> Export PDF</>}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          {...register("markdown")}
          placeholder="Write Markdown here..."
          className="w-full h-96 bg-background border border-border rounded-2xl p-4 text-xs font-mono text-foreground focus:outline-none focus:border-red-500 resize-none"
          spellCheck={false}
        />

        <div className="w-full h-96 bg-muted/30 border border-border rounded-2xl p-4 overflow-auto space-y-3">
          {renderMutation.isPending && !rendered ? (
            <div className="h-full flex items-center justify-center">
              <SpinnerLoader size="md" accent="red" />
            </div>
          ) : rendered ? (
            <div
              className="prose prose-sm dark:prose-invert max-w-none text-foreground text-xs leading-relaxed"
              dangerouslySetInnerHTML={{ __html: rendered.html }}
            />
          ) : (
            <p className="text-xs text-muted-foreground">Preview appears here...</p>
          )}
        </div>
      </div>
    </div>
  );
}
