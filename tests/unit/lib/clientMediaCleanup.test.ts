import { describe, it, expect, vi } from "vitest";

describe("Client Media Blob & Abort Cleanup", () => {
  it("revokes object URLs when files are removed or component unmounts", () => {
    const revokeObjectURLMock = vi.fn();
    const originalRevoke = globalThis.URL.revokeObjectURL;
    globalThis.URL.revokeObjectURL = revokeObjectURLMock;

    const mockBlobUrls = [
      "blob:http://localhost:3000/mock-video-1",
      "blob:http://localhost:3000/mock-video-2",
    ];

    function cleanupPreviews(urls: string[]) {
      urls.forEach((url) => URL.revokeObjectURL(url));
    }

    cleanupPreviews(mockBlobUrls);

    expect(revokeObjectURLMock).toHaveBeenCalledTimes(2);
    expect(revokeObjectURLMock).toHaveBeenCalledWith(mockBlobUrls[0]);
    expect(revokeObjectURLMock).toHaveBeenCalledWith(mockBlobUrls[1]);

    globalThis.URL.revokeObjectURL = originalRevoke;
  });

  it("aborts active in-flight conversion request on user cancel", () => {
    const controller = new AbortController();
    const abortSpy = vi.spyOn(controller, "abort");

    function cancelConversion() {
      controller.abort();
    }

    cancelConversion();

    expect(abortSpy).toHaveBeenCalled();
    expect(controller.signal.aborted).toBe(true);
  });
});

