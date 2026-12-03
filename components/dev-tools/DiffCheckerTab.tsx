"use client";

import { useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GitCompare, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { diffSchema, DiffFormValues } from "@/app/lib/schemas/devToolsSchema";
import { useDiffApi } from "@/app/hooks/useDevToolsApi";
import { useDebounce } from "@/app/hooks/useDebounce";
import { ButtonLoader, SpinnerLoader } from "@/lib/components/ui/loaders";

export default function DiffCheckerTab() {
  const { register, watch } = useForm<DiffFormValues>({
    resolver: zodResolver(diffSchema),
    defaultValues: {
      left: "{\n  \"service\": \"convertit\",\n  \"version\": 1,\n  \"status\": \"beta\"\n}",
      right: "{\n  \"service\": \"convertit\",\n  \"version\": 2,\n  \"status\": \"production\"\n}",
      mode: "line",
      ignoreWhitespace: false,
    },
  });

  const left = watch("left");
  const right = watch("right");
  const mode = watch("mode");
  const ignoreWhitespace = watch("ignoreWhitespace");

  const debouncedLeft = useDebounce(left, 300);
  const debouncedRight = useDebounce(right, 300);

  const { diffMutation, saveSnapshotMutation } = useDiffApi();

  useEffect(() => {
    diffMutation.mutate({
      left: debouncedLeft,
      right: debouncedRight,
      mode,
      ignoreWhitespace,
    });
  }, [debouncedLeft, debouncedRight, mode, ignoreWhitespace]);

  const handleCopyPatch = useCallback(() => {
    if (!diffMutation.data?.unifiedPatch) return;
    void navigator.clipboard.writeText(diffMutation.data.unifiedPatch);
    toast.success("Unified patch copied!");
  }, [diffMutation.data]);

  const handleShare = useCallback(() => {
    saveSnapshotMutation.mutate(
      { leftContent: left, rightContent: right, mode },
      {
        onSuccess: (data) => {
          const link = `${window.location.origin}/developer?tool=diff&slug=${data.slug}`;
          void navigator.clipboard.writeText(link);
          toast.success(`Saved diff (${data.slug}) & copied link!`);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  }, [saveSnapshotMutation, left, right, mode]);

  const result = diffMutation.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex flex-wrap items-center gap-2">
          <GitCompare className="w-4 h-4 text-red-500" />
          <select
            {...register("mode")}
            className="bg-background border border-border rounded-lg px-2.5 py-1 text-xs font-semibold text-foreground"
          >
            <option value="line">Line Diff</option>
            <option value="word">Word Diff</option>
            <option value="char">Character Diff</option>
            <option value="json">Canonical JSON Diff</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
            <input type="checkbox" {...register("ignoreWhitespace")} className="checkbox checkbox-xs checkbox-error" />
            <span>Ignore whitespace</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          {result && (
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                +{result.stats.additions}
              </span>
              <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-500">
                -{result.stats.deletions}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleCopyPatch}
            disabled={!result?.unifiedPatch}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-medium text-foreground cursor-pointer disabled:opacity-50"
          >
            <Copy className="w-3.5 h-3.5" /> Patch
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={saveSnapshotMutation.isPending}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {saveSnapshotMutation.isPending ? <ButtonLoader label="Saving..." /> : <><Share2 className="w-3.5 h-3.5" /> Share</>}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          {...register("left")}
          placeholder="Original text..."
          className="w-full h-48 bg-background border border-border rounded-2xl p-3 text-xs font-mono text-foreground focus:outline-none focus:border-red-500 resize-none"
          spellCheck={false}
        />
        <textarea
          {...register("right")}
          placeholder="Modified text..."
          className="w-full h-48 bg-background border border-border rounded-2xl p-3 text-xs font-mono text-foreground focus:outline-none focus:border-red-500 resize-none"
          spellCheck={false}
        />
      </div>

      <div className="bg-muted/30 border border-border rounded-2xl p-4 max-h-64 overflow-auto font-mono text-xs space-y-1">
        {diffMutation.isPending && !result ? (
          <div className="py-8 flex justify-center">
            <SpinnerLoader size="md" accent="red" />
          </div>
        ) : diffMutation.error ? (
          <p className="text-red-500">{diffMutation.error.message}</p>
        ) : result?.identical ? (
          <p className="text-emerald-600 dark:text-emerald-400">Inputs are identical.</p>
        ) : (
          result?.hunks.map((h, i) => (
            <pre
              key={i}
              className={`whitespace-pre-wrap px-2 py-0.5 rounded ${
                h.type === "insert"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : h.type === "delete"
                  ? "bg-red-500/15 text-red-600 dark:text-red-300"
                  : "text-foreground/80"
              }`}
            >
              {h.text}
            </pre>
          ))
        )}
      </div>
    </div>
  );
}
