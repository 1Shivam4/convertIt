import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { usePDFConversion } from "@/app/hooks/usePDFConversion";
import { usePDFConversionStore } from "@/app/store/usePDFConversionStore";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);
  return Wrapper;
}

describe("usePDFConversion API calls (Images to PDF & Edit PDF)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    usePDFConversionStore.getState().resetAll();
  });

  it("posts FormData to /api/v1/pdf/images-to-pdf with layout options", async () => {
    const img1 = new File([new Uint8Array([1, 2, 3])], "photo1.png", { type: "image/png" });
    const img2 = new File([new Uint8Array([4, 5, 6])], "photo2.jpg", { type: "image/jpeg" });
    usePDFConversionStore.getState().addFiles([img1, img2]);

    const mockPdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(mockPdfBlob, { status: 200, headers: { "Content-Type": "application/pdf" } })
    );

    const { result } = renderHook(() => usePDFConversion(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.convertDocument({
        selectedFormatId: "images-to-pdf",
        rotateAngle: "90",
        pdfaVersion: "PDF/A-1b",
        password: "",
        pageSize: "Letter",
        orientation: "landscape",
        margin: "normal",
        fit: "cover",
      });
    });

    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("/api/v1/pdf/images-to-pdf");
    expect(init?.method).toBe("POST");
    const fd = init?.body as FormData;
    expect(fd.getAll("files")).toHaveLength(2);
    expect(fd.get("pageSize")).toBe("Letter");
    expect(fd.get("orientation")).toBe("landscape");
    expect(fd.get("margin")).toBe("normal");
    expect(fd.get("fit")).toBe("cover");
  });

  it("posts FormData to /api/v1/pdf/edit with operations JSON", async () => {
    const pdf = new File([new Uint8Array([37, 80, 68, 70])], "doc.pdf", { type: "application/pdf" });
    usePDFConversionStore.getState().setFile(pdf);

    const mockPdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(mockPdfBlob, { status: 200, headers: { "Content-Type": "application/pdf" } })
    );

    const { result } = renderHook(() => usePDFConversion(), { wrapper: createWrapper() });
    const opsJson = JSON.stringify([{ type: "rotate", pages: [1], angle: 90 }]);

    await act(async () => {
      result.current.convertDocument({
        selectedFormatId: "edit",
        rotateAngle: "90",
        pdfaVersion: "PDF/A-1b",
        password: "",
        editOperationsJson: opsJson,
      });
    });

    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("/api/v1/pdf/edit");
    const fd = init?.body as FormData;
    expect(fd.get("operations")).toBe(opsJson);
    expect(fd.get("file")).toBeTruthy();
  });
});
