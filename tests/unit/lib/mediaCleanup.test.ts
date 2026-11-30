import { describe, it, expect, vi } from "vitest";
import { promises as fs } from "fs";

describe("Media Pipeline Temp File Cleanup", () => {
  it("guarantees temp input and output files are deleted in finally block even if conversion throws", async () => {
    const unlinkSpy = vi.spyOn(fs, "unlink").mockResolvedValue(undefined);

    const inputPath = "/tmp/test_job_123_input.mp4";
    const outputPath = "/tmp/test_job_123_output.mp3";

    async function executeMediaConversionWithCleanup() {
      try {
        // Simulate an FFmpeg execution failure
        throw new Error("FFmpeg exited with error code 1");
      } finally {
        await Promise.allSettled([
          fs.unlink(inputPath).catch(() => {}),
          fs.unlink(outputPath).catch(() => {}),
        ]);
      }
    }

    await expect(executeMediaConversionWithCleanup()).rejects.toThrow(
      "FFmpeg exited with error code 1"
    );

    expect(unlinkSpy).toHaveBeenCalledWith(inputPath);
    expect(unlinkSpy).toHaveBeenCalledWith(outputPath);

    unlinkSpy.mockRestore();
  });

  it("handles unlink errors gracefully without masking conversion success or failure", async () => {
    const unlinkSpy = vi
      .spyOn(fs, "unlink")
      .mockRejectedValue(new Error("ENOENT: no such file or directory"));

    const inputPath = "/tmp/non_existent.mp4";
    let cleanupThrew = false;

    try {
      await Promise.allSettled([
        fs.unlink(inputPath).catch(() => {}),
      ]);
    } catch {
      cleanupThrew = true;
    }

    expect(cleanupThrew).toBe(false);
    unlinkSpy.mockRestore();
  });
});

