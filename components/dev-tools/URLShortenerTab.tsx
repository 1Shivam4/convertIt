"use client";

import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link2, Copy, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { shortUrlSchema, ShortURLFormValues } from "@/app/lib/schemas/devToolsSchema";
import { useShortURLApi } from "@/app/hooks/useDevToolsApi";
import { ButtonLoader, SpinnerLoader } from "@/lib/components/ui/loaders";

export default function URLShortenerTab() {
  const [lastCreated, setLastCreated] = useState<{ shortUrl: string; shortCode: string } | null>(null);
  const { listQuery, createMutation, deleteMutation } = useShortURLApi(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ShortURLFormValues>({
    resolver: zodResolver(shortUrlSchema),
    defaultValues: {
      url: "",
      customAlias: "",
      title: "",
      expiresInDays: 30,
    },
  });

  const onSubmit = useCallback(
    (values: ShortURLFormValues) => {
      createMutation.mutate(values, {
        onSuccess: (data) => {
          setLastCreated({ shortUrl: data.shortUrl, shortCode: data.shortCode });
          void navigator.clipboard.writeText(data.shortUrl);
          toast.success("Short URL created & copied!");
          reset();
        },
        onError: (err) => toast.error(err.message),
      });
    },
    [createMutation, reset]
  );

  const handleDelete = useCallback(
    (id: string) => {
      deleteMutation.mutate(id, {
        onSuccess: () => toast.success("Short URL deleted"),
        onError: (err) => toast.error(err.message),
      });
    },
    [deleteMutation]
  );

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 pb-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-red-500" />
          <span className="text-sm font-bold text-foreground">Create Short URL</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          <div className="md:col-span-2">
            <input
              type="url"
              {...register("url")}
              placeholder="https://example.com/very/long/url"
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-red-500"
            />
            {errors.url && <p className="text-[11px] text-red-500 mt-1">{errors.url.message}</p>}
          </div>

          <div>
            <input
              type="text"
              {...register("customAlias")}
              placeholder="Custom alias (optional)"
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-red-500"
            />
            {errors.customAlias && <p className="text-[11px] text-red-500 mt-1">{errors.customAlias.message}</p>}
          </div>

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {createMutation.isPending ? <ButtonLoader label="Shortening..." /> : "Shorten URL"}
          </button>
        </div>
      </form>

      {lastCreated && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Ready to Share</p>
            <p className="text-xs font-mono text-foreground truncate">{lastCreated.shortUrl}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(lastCreated.shortUrl);
                toast.success("Copied!");
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-border text-xs font-medium text-foreground cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <a
              href={`/s/${lastCreated.shortCode}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-border text-xs font-medium text-foreground"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open
            </a>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Your Short Links
          </h3>
          {listQuery.isLoading && <SpinnerLoader size="sm" accent="red" />}
        </div>

        {listQuery.data && listQuery.data.items.length > 0 ? (
          <div className="space-y-2 max-h-64 overflow-auto studio-scrollbar">
            {listQuery.data.items.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-muted/30 border border-border flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-red-500">/s/{item.shortCode}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-card border border-border text-muted-foreground">
                      {item.clickCount} clicks
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate mt-0.5">{item.originalUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                  aria-label={`Delete ${item.shortCode}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-xl">
            Sign in to view and manage your saved short links &amp; click analytics.
          </p>
        )}
      </div>
    </div>
  );
}
