import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { useMarkdownApi, useDiffApi, useShortURLApi } from "@/app/hooks/useDevToolsApi";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return Wrapper;
}

describe("useDevToolsApi (Markdown, Diff, URL Shortener)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("calls POST /api/v1/tools/markdown/render", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          html: "<h1>Hi</h1>",
          toc: [{ level: 1, text: "Hi", id: "hi" }],
          stats: { words: 1, characters: 4, lines: 1, headings: 1, readingTimeMin: 1 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const { result } = renderHook(() => useMarkdownApi(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.renderMutation.mutateAsync({
        markdown: "# Hi",
        title: "Test",
        sanitize: true,
      });
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/tools/markdown/render",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("calls POST /api/v1/tools/diff", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          mode: "line",
          identical: false,
          stats: { additions: 1, deletions: 1, unchanged: 0 },
          hunks: [],
          unifiedPatch: "@@",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const { result } = renderHook(() => useDiffApi(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.diffMutation.mutateAsync({
        left: "a",
        right: "b",
        mode: "line",
        ignoreWhitespace: false,
      });
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/tools/diff",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("calls POST /api/v1/urls to create a short URL", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: "1",
          shortCode: "docs",
          shortUrl: "http://localhost:3000/s/docs",
          originalUrl: "https://example.com",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    const { result } = renderHook(() => useShortURLApi(false), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.createMutation.mutateAsync({
        url: "https://example.com",
        customAlias: "docs",
        title: "Docs",
        expiresInDays: 7,
      });
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/urls",
      expect.objectContaining({ method: "POST" })
    );
  });
});
