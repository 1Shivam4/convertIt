"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  LARGE_FILE_UPLOAD_THRESHOLD_BYTES,
  requestPresignedUpload,
  putFileToStorageWithProgress,
} from "@/app/lib/pdf/pdfUploadOffload";

export interface StagedFileEntry {
  status: "uploading" | "ready" | "error";
  progress: number;
  fileKey?: string;
  error?: string;
}

function fileSignature(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

/**
 * Plug-and-play eager background upload hook for PDF, Image, and Media studios.
 * Files > 9 MB start uploading to MinIO/R2 immediately on drop so Convert is instant.
 */
export function useStagedUpload() {
  const [stagedMap, setStagedMap] = useState<Record<string, StagedFileEntry>>({});
  const controllersRef = useRef<Record<string, AbortController>>({});

  const stageFile = useCallback(async (file: File) => {
    if (file.size <= LARGE_FILE_UPLOAD_THRESHOLD_BYTES) return;

    const sig = fileSignature(file);
    if (controllersRef.current[sig]) return;

    const controller = new AbortController();
    controllersRef.current[sig] = controller;

    setStagedMap((prev) => ({
      ...prev,
      [sig]: { status: "uploading", progress: 1 },
    }));

    try {
      const presigned = await requestPresignedUpload(file, controller.signal);
      await putFileToStorageWithProgress(
        presigned.uploadUrl,
        file,
        controller.signal,
        (pct) => {
          setStagedMap((prev) => ({
            ...prev,
            [sig]: { status: "uploading", progress: pct, fileKey: presigned.fileKey },
          }));
        }
      );

      setStagedMap((prev) => ({
        ...prev,
        [sig]: { status: "ready", progress: 100, fileKey: presigned.fileKey },
      }));
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setStagedMap((prev) => ({
        ...prev,
        [sig]: { status: "error", progress: 0, error: err?.message || "Upload failed" },
      }));
    }
  }, []);

  const stageFiles = useCallback(
    (files: File[]) => {
      files.forEach((f) => {
        void stageFile(f);
      });
    },
    [stageFile]
  );

  const unstageFile = useCallback((file: File) => {
    const sig = fileSignature(file);
    controllersRef.current[sig]?.abort();
    delete controllersRef.current[sig];
    setStagedMap((prev) => {
      if (!(sig in prev)) return prev;
      const next = { ...prev };
      delete next[sig];
      return next;
    });
  }, []);

  const clearStaged = useCallback(() => {
    Object.values(controllersRef.current).forEach((c) => c.abort());
    controllersRef.current = {};
    setStagedMap({});
  }, []);

  const getStagedEntry = useCallback(
    (file: File | null): StagedFileEntry | null => {
      if (!file) return null;
      return stagedMap[fileSignature(file)] ?? null;
    },
    [stagedMap]
  );

  useEffect(() => {
    return () => {
      Object.values(controllersRef.current).forEach((c) => c.abort());
    };
  }, []);

  return {
    stagedMap,
    stageFile,
    stageFiles,
    unstageFile,
    clearStaged,
    getStagedEntry,
  };
}
