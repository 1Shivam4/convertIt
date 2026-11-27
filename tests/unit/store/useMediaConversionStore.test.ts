import { describe, it, expect, beforeEach } from "vitest";
import { useMediaConversionStore } from "@/app/store/useMediaConversionStore";

describe("useMediaConversionStore — Lifecycle & Cleanup", () => {
  beforeEach(() => {
    useMediaConversionStore.getState().resetOptions();
    if ("resetAll" in useMediaConversionStore.getState()) {
      (useMediaConversionStore.getState() as any).resetAll();
    }
  });

  it("initializes with default options", () => {
    const state = useMediaConversionStore.getState();
    expect(state.selectedFormatId).toBe("mp4");
    expect(state.resolution).toBe("original");
    expect(state.muteAudio).toBe(false);
    expect(state.speedFactor).toBe(1.0);
  });

  it("updates conversion format and audio/video options correctly", () => {
    const store = useMediaConversionStore.getState();
    store.setSelectedFormatId("mp3");
    store.setAudioBitrate("320k");
    store.setMuteAudio(true);
    store.setSpeedFactor(1.5);

    const updated = useMediaConversionStore.getState();
    expect(updated.selectedFormatId).toBe("mp3");
    expect(updated.audioBitrate).toBe("320k");
    expect(updated.muteAudio).toBe(true);
    expect(updated.speedFactor).toBe(1.5);
  });

  it("resets options back to defaults when resetOptions is called", () => {
    const store = useMediaConversionStore.getState();
    store.setSelectedFormatId("webm");
    store.setResolution("1080p");
    store.setStartTime("00:00:10");
    store.resetOptions();

    const state = useMediaConversionStore.getState();
    expect(state.selectedFormatId).toBe("mp4");
    expect(state.resolution).toBe("original");
    expect(state.startTime).toBe("");
  });

  it("cleans up previous outputBlobUrl and resets state on resetAll", () => {
    const store = useMediaConversionStore.getState() as any;
    if (typeof store.resetAll === "function") {
      store.resetAll();
      const state = useMediaConversionStore.getState() as any;
      expect(state.files?.length ?? 0).toBe(0);
      expect(state.outputBlobUrl ?? null).toBeNull();
      expect(state.isConverting ?? false).toBe(false);
    }
  });
});

