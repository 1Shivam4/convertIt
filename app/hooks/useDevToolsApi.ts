"use client";

import { useRef, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MarkdownFormValues,
  DiffFormValues,
  ShortURLFormValues,
} from "@/app/lib/schemas/devToolsSchema";

export interface MarkdownRenderResponse {
  html: string;
  toc: Array<{ level: number; text: string; id: string }>;
  stats: {
    words: number;
    characters: number;
    lines: number;
    headings: number;
    readingTimeMin: number;
  };
}

export interface DiffResponse {
  mode: string;
  identical: boolean;
  stats: { additions: number; deletions: number; unchanged: number };
  hunks: Array<{ type: "equal" | "insert" | "delete"; text: string; lineCount: number }>;
  unifiedPatch: string;
}

export interface ShortURLItem {
  id: string;
  shortCode: string;
  originalUrl: string;
  title?: string | null;
  clickCount: number;
  expiresAt?: string | null;
  createdAt: string;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error) return data.error;
  } catch {
    // ignore parse failure
  }
  return fallback;
}

export function useMarkdownApi() {
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const renderMutation = useMutation<MarkdownRenderResponse, Error, MarkdownFormValues>({
    mutationFn: async (values) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const res = await fetch("/api/v1/tools/markdown/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markdown: values.markdown, sanitize: values.sanitize }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(await parseError(res, "Markdown render failed"));
      return res.json();
    },
  });

  const exportPdfMutation = useMutation<Blob, Error, { markdown: string; title?: string }>({
    mutationFn: async (payload) => {
      const res = await fetch("/api/v1/tools/markdown/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await parseError(res, "Markdown PDF export failed"));
      return res.blob();
    },
  });

  const saveSnippetMutation = useMutation<{ slug: string }, Error, { title?: string; content: string }>({
    mutationFn: async (payload) => {
      const res = await fetch("/api/v1/tools/markdown/snippets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, isPublic: true, expiresInDays: 7 }),
      });
      if (!res.ok) throw new Error(await parseError(res, "Failed to save snippet"));
      return res.json();
    },
  });

  return { renderMutation, exportPdfMutation, saveSnippetMutation };
}

export function useDiffApi() {
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const diffMutation = useMutation<DiffResponse, Error, DiffFormValues>({
    mutationFn: async (values) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const res = await fetch("/api/v1/tools/diff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(await parseError(res, "Diff computation failed"));
      return res.json();
    },
  });

  const saveSnapshotMutation = useMutation<
    { slug: string },
    Error,
    { leftContent: string; rightContent: string; mode: string }
  >({
    mutationFn: async (payload) => {
      const res = await fetch("/api/v1/tools/diff/snapshots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, expiresInDays: 7 }),
      });
      if (!res.ok) throw new Error(await parseError(res, "Failed to save diff snapshot"));
      return res.json();
    },
  });

  return { diffMutation, saveSnapshotMutation };
}

export function useShortURLApi(enabledList: boolean) {
  const queryClient = useQueryClient();

  const listQuery = useQuery<{ items: ShortURLItem[]; total: number }, Error>({
    queryKey: ["short-urls"],
    queryFn: async ({ signal }) => {
      const res = await fetch("/api/v1/urls?page=1&limit=20", { signal });
      if (res.status === 401) return { items: [], total: 0 };
      if (!res.ok) throw new Error(await parseError(res, "Failed to load short URLs"));
      return res.json();
    },
    enabled: enabledList,
  });

  const createMutation = useMutation<
    { id: string; shortCode: string; shortUrl: string; originalUrl: string },
    Error,
    ShortURLFormValues
  >({
    mutationFn: async (values) => {
      const res = await fetch("/api/v1/urls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) throw new Error(await parseError(res, "Failed to create short URL"));
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["short-urls"] });
    },
  });

  const deleteMutation = useMutation<{ deleted: boolean }, Error, string>({
    mutationFn: async (id) => {
      const res = await fetch(`/api/v1/urls/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await parseError(res, "Failed to delete short URL"));
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["short-urls"] });
    },
  });

  return { listQuery, createMutation, deleteMutation };
}
