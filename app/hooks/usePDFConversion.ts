"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePDFConversionStore } from "@/app/store/usePDFConversionStore";
import { PDF_FORMAT_OPTIONS } from "@/app/utils/vars";
import { rotatePDFPages, deletePDFPages, extractPDFPages, mergePDFDocuments, splitPDFIntoChunks } from "@/app/lib/pdf/pdfLibUtils";
import { renderPdfPagesToImages, extractPdfText } from "@/app/lib/pdf/pdfToImageUtils";
import { PDFConverterFormValues } from "@/app/lib/schemas/pdfConverterSchema";

interface ActiveJob {
  jobId: string;
  fileName: string;
}

function uploadFormDataWithProgress(
  url: string,
  formData: FormData,
  signal: AbortSignal,
  onUploadPercent: (pct: number) => void
): Promise<{ status: number; contentType: string; blob: Blob }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "blob";

    const onAbort = () => xhr.abort();
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onUploadPercent(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      signal.removeEventListener("abort", onAbort);
      const contentType = xhr.getResponseHeader("content-type") || "";
      resolve({ status: xhr.status, contentType, blob: xhr.response });
    };

    xhr.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Network error while uploading document."));
    };

    xhr.onabort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new DOMException("Aborted", "AbortError"));
    };

    xhr.send(formData);
  });
}

// Documents above this size skip the Next.js proxy entirely: the browser PUTs the
// bytes straight into the bucket and the API only orchestrates the job.
const LARGE_FILE_UPLOAD_THRESHOLD_BYTES = 50 * 1024 * 1024;

// Tools the background worker can run against a bucket-staged file.
const LARGE_FILE_OFFLOAD_TOOLS = new Set<string>([
  "compress",
  "rotate",
  "flatten",
  "pdfa",
  "encrypt",
  "decrypt",
  "watermark",
  "split",
  "stamp",
]);

interface PresignedUpload {
  uploadUrl: string;
  fileKey: string;
}

async function requestPresignedUpload(file: File): Promise<PresignedUpload> {
  const res = await fetch("/api/v1/storage/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filename: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(detail || `Could not prepare the direct upload (status ${res.status}).`);
  }

  const json = await res.json();
  const uploadUrl: string = json.uploadUrl || json.upload_url || "";
  const fileKey: string = json.fileKey || json.file_key || "";
  if (!uploadUrl || !fileKey) {
    throw new Error("Storage did not return an upload URL. Please retry.");
  }
  return { uploadUrl, fileKey };
}

function putFileToStorageWithProgress(
  url: string,
  file: File,
  signal: AbortSignal,
  onUploadPercent: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

    const onAbort = () => xhr.abort();
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    signal.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onUploadPercent(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      signal.removeEventListener("abort", onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(
        new Error(
          `Direct upload to storage failed (status ${xhr.status}). Verify the bucket CORS rules allow PUT from this origin.`
        )
      );
    };

    xhr.onerror = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new Error("Network error while uploading to storage. Verify the bucket CORS rules."));
    };

    xhr.onabort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(new DOMException("Aborted", "AbortError"));
    };

    xhr.send(file);
  });
}

// Only the option values the worker understands are forwarded; large in-memory
// payloads and client-only fields stay in the browser.
function buildPDFJobOptions(
  values: PDFConverterFormValues,
  stampFileKey?: string
): Record<string, unknown> {
  const options: Record<string, unknown> = { ...values };
  delete options.htmlContent;
  delete options.markdownContent;
  delete options.editOperationsJson;
  if (stampFileKey) {
    options.stampFileKey = stampFileKey;
  }
  return options;
}

type ConversionResult =
  | { mode: "sync"; blob: Blob; fileName: string }
  | { mode: "async"; jobId: string; fileName: string };

export function usePDFConversion() {
  const {
    file,
    files,
    stage,
    pageRotations,
    deletedPages,
    selectedPages,
    concurrency,
    useQueue,
    stampFile,
    startConversion,
    completeConversion,
    setError,
    setJobId,
    setJobStatus,
    setProgress,
    resetConversion,
  } = usePDFConversionStore();

  const [activeJob, setActiveJob] = useState<ActiveJob | null>(null);
  const jobStartedAtRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ── 1. TanStack Query: Background Job Status Poller ────────────────────────
  const { data: jobStatusData, error: jobPollError } = useQuery({
    queryKey: ["pdf-job-status", activeJob?.jobId],
    queryFn: async ({ signal }) => {
      if (!activeJob?.jobId) return null;
      const res = await fetch(`/api/jobs/${activeJob.jobId}/status`, { signal });
      if (!res.ok) {
        throw new Error("Failed to retrieve background conversion status.");
      }
      return res.json();
    },
    enabled: Boolean(activeJob?.jobId),
    retry: 2,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "COMPLETED" || status === "FAILED") return false;
      return 1200; // Poll every 1.2s while QUEUED or PROCESSING
    },
    refetchIntervalInBackground: true,
  });

  // Handle updates & stall/timeout detection from background query polling
  useEffect(() => {
    if (!activeJob) return;

    if (jobPollError) {
      const errMsg = jobPollError.message || "Lost connection while polling job status.";
      setError(errMsg);
      toast.error(errMsg);
      setActiveJob(null);
      return;
    }

    if (!jobStatusData) return;

    const elapsedMs = jobStartedAtRef.current ? Date.now() - jobStartedAtRef.current : 0;
    if (jobStatusData.status === "QUEUED" && elapsedMs > 45_000) {
      const msg = "Worker did not pick up the job within 45s. Make sure the worker daemon (go run ./cmd/worker) is running.";
      setError(msg);
      toast.error(msg);
      setActiveJob(null);
      return;
    }
    if (jobStatusData.status === "PROCESSING" && elapsedMs > 6 * 60_000) {
      const msg = "Background processing timed out after 6 minutes. Check the worker terminal logs for details.";
      setError(msg);
      toast.error(msg);
      setActiveJob(null);
      return;
    }

    setJobStatus(jobStatusData.status);

    if (jobStatusData.progress) {
      setProgress(jobStatusData.progress);
    } else if (jobStatusData.status === "PROCESSING") {
      setProgress(60);
    }

    if (jobStatusData.status === "COMPLETED") {
      const downloadUrl = jobStatusData.downloadUrl || `/api/jobs/${activeJob.jobId}/download`;
      fetch(downloadUrl)
        .then((res) => {
          if (!res.ok) throw new Error("Failed to download converted document.");
          return res.blob();
        })
        .then((blob) => {
          setProgress(100);
          completeConversion(blob, activeJob.fileName);
          toast.success("Conversion completed!");
          setActiveJob(null);
        })
        .catch((err) => {
          setError(err?.message || "Error retrieving converted file.");
          toast.error(err?.message || "Download failed.");
          setActiveJob(null);
        });
    } else if (jobStatusData.status === "FAILED") {
      const errMsg = jobStatusData.error || "Background conversion job failed.";
      setError(errMsg);
      toast.error(errMsg);
      setActiveJob(null);
    }
  }, [jobStatusData, activeJob, setJobStatus, setProgress, completeConversion, setError]);

  // ── 2. TanStack Query: Conversion Mutation ─────────────────────────────────
  const mutation = useMutation<ConversionResult, Error, PDFConverterFormValues>({
    mutationFn: async (values: PDFConverterFormValues) => {
      const activeFile = file || files[0];
      if (!activeFile && values.selectedFormatId !== "html-to-pdf" && values.selectedFormatId !== "markdown-to-pdf") {
        throw new Error("Please upload a PDF document first.");
      }

      startConversion();
      abortControllerRef.current = new AbortController();
      const controller = abortControllerRef.current;

      const formatDef =
        PDF_FORMAT_OPTIONS.find((f) => f.id === values.selectedFormatId) || PDF_FORMAT_OPTIONS[0];

      // Step A: Client-Side Interactive Rotations & Deletions
      let workingFile = activeFile;
      const hasRotations = Object.keys(pageRotations).length > 0;
      const hasDeletions = deletedPages.length > 0;

      if (workingFile && (hasRotations || hasDeletions)) {
        let currentBytes: Uint8Array = new Uint8Array(await workingFile.arrayBuffer());
        if (hasRotations) {
          currentBytes = await rotatePDFPages(currentBytes.buffer as ArrayBuffer, pageRotations);
        }
        if (hasDeletions) {
          currentBytes = await deletePDFPages(currentBytes.buffer as ArrayBuffer, deletedPages);
        }
        workingFile = new File([currentBytes.buffer as ArrayBuffer], workingFile.name, {
          type: "application/pdf",
        });
      }

      // Step B: Client-Side Page Split / Extraction
      if (values.selectedFormatId === "split" && workingFile) {
        const mode = values.splitMode ?? "range";
        const baseName = workingFile.name.substring(0, workingFile.name.lastIndexOf(".")) || "doc";

        if (mode === "each_page" || mode === "every_n") {
          const buf = await workingFile.arrayBuffer();
          const chunkSize = mode === "each_page" ? 1 : Math.max(1, values.splitEveryN ?? 2);
          const chunks = await splitPDFIntoChunks(buf, chunkSize);
          const JSZip = (await import("jszip")).default;
          const zip = new JSZip();
          chunks.forEach((c) => zip.file(c.fileName, c.bytes));
          const zipBlob = await zip.generateAsync({ type: "blob" });
          return { mode: "sync", blob: zipBlob, fileName: `${baseName}_split.zip` };
        }

        let targetPages: number[] = [];
        if (selectedPages.length > 0) {
          targetPages = selectedPages;
        } else if (values.splitSpan) {
          const parts = values.splitSpan.split(",");
          parts.forEach((p) => {
            const range = p.trim().split("-");
            if (range.length === 2) {
              const start = parseInt(range[0], 10) - 1;
              const end = parseInt(range[1], 10) - 1;
              for (let i = start; i <= end; i++) {
                if (!isNaN(i)) targetPages.push(i);
              }
            } else if (range.length === 1) {
              const num = parseInt(range[0], 10) - 1;
              if (!isNaN(num)) targetPages.push(num);
            }
          });
        }

        if (targetPages.length > 0) {
          const buf = await workingFile.arrayBuffer();
          const extracted = await extractPDFPages(buf, targetPages);
          const blob = new Blob([extracted.buffer as ArrayBuffer], { type: "application/pdf" });
          return { mode: "sync", blob, fileName: `${baseName}_split.pdf` };
        }
      }

      // Step C: Client-Side PDF Merge
      if (values.selectedFormatId === "merge" && files.length > 1) {
        const buffers = await Promise.all(files.map((f) => f.arrayBuffer()));
        const mergedBytes = await mergePDFDocuments(buffers);
        const blob = new Blob([mergedBytes.buffer as ArrayBuffer], { type: "application/pdf" });
        const baseName = activeFile?.name.substring(0, activeFile.name.lastIndexOf(".")) || "merged";
        return { mode: "sync", blob, fileName: `${baseName}_merged.pdf` };
      }

      // Step D: Client-Side PDF to PNG / JPG
      if ((values.selectedFormatId === "png" || values.selectedFormatId === "jpg") && workingFile) {
        const format = values.selectedFormatId === "jpg" ? "jpeg" : "png";
        const buf = await workingFile.arrayBuffer();
        const { blob, isZip } = await renderPdfPagesToImages(buf, format);
        const baseName = workingFile.name.substring(0, workingFile.name.lastIndexOf(".")) || "doc";
        const ext = isZip ? "zip" : format === "jpeg" ? "jpg" : "png";
        return { mode: "sync", blob, fileName: `${baseName}_images.${ext}` };
      }

      // Step E: Client-Side Plain Text (TXT) extraction
      if (values.selectedFormatId === "txt" && workingFile) {
        const buf = await workingFile.arrayBuffer();
        const textBlob = await extractPdfText(buf);
        const baseName = workingFile.name.substring(0, workingFile.name.lastIndexOf(".")) || "doc";
        return { mode: "sync", blob: textBlob, fileName: `${baseName}.txt` };
      }

      // Step F: HTML to PDF
      if (values.selectedFormatId === "html-to-pdf") {
        const rawHtml = values.htmlContent?.trim()
          ? values.htmlContent
          : activeFile
            ? await activeFile.text()
            : "";
        if (!rawHtml.trim()) {
          throw new Error("Please enter HTML content or upload an .html file.");
        }
        const htmlBlob = new Blob([rawHtml], { type: "text/html" });
        const htmlFile = new File([htmlBlob], "index.html", { type: "text/html" });
        const formData = new FormData();
        formData.append("files", htmlFile, "index.html");

        const res = await fetch("/api/pdf/html-to-pdf", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "HTML to PDF failed");
          throw new Error(errText);
        }
        return { mode: "sync", blob: await res.blob(), fileName: "converted.pdf" };
      }

      // Step G: Markdown to PDF
      if (values.selectedFormatId === "markdown-to-pdf") {
        const rawMd = values.markdownContent?.trim()
          ? values.markdownContent
          : activeFile
            ? await activeFile.text()
            : "";
        if (!rawMd.trim()) {
          throw new Error("Please enter Markdown content or upload a .md file.");
        }
        const htmlWrap = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:800px;margin:40px auto;padding:0 24px;line-height:1.65;color:#111}pre{background:#f4f4f5;padding:12px;border-radius:6px;overflow-x:auto}code{font-family:monospace}</style></head><body>{{ toHTML "document.md" }}</body></html>`;
        const formData = new FormData();
        formData.append("files", new File([new Blob([htmlWrap])], "index.html", { type: "text/html" }));
        formData.append("files", new File([new Blob([rawMd])], "document.md", { type: "text/markdown" }));

        const res = await fetch("/api/pdf/markdown-to-pdf", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "Markdown to PDF failed");
          throw new Error(errText);
        }
        return { mode: "sync", blob: await res.blob(), fileName: "converted.pdf" };
      }

      // Step G2: Images to PDF (Backend Module A)
      if (values.selectedFormatId === "images-to-pdf") {
        const imageFiles = files.length > 0 ? files : activeFile ? [activeFile] : [];
        if (imageFiles.length === 0) {
          throw new Error("Please upload at least one image.");
        }
        const formData = new FormData();
        imageFiles.forEach((img) => formData.append("files", img, img.name));
        formData.append("pageSize", values.pageSize || "A4");
        formData.append("orientation", values.orientation || "portrait");
        formData.append("margin", values.margin || "small");
        formData.append("fit", values.fit || "contain");

        const res = await fetch("/api/v1/pdf/images-to-pdf", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "Images to PDF failed");
          throw new Error(errText);
        }
        return { mode: "sync", blob: await res.blob(), fileName: "images-merged.pdf" };
      }

      // Step G3: Edit PDF (Backend Module B)
      if (values.selectedFormatId === "edit" && workingFile) {
        if (!values.editOperationsJson?.trim()) {
          throw new Error("Please add at least one PDF edit operation.");
        }
        const formData = new FormData();
        formData.append("file", workingFile, workingFile.name);
        formData.append("operations", values.editOperationsJson);

        const res = await fetch("/api/v1/pdf/edit", {
          method: "POST",
          body: formData,
          signal: controller.signal,
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "Edit PDF failed");
          throw new Error(errText);
        }
        const baseName = workingFile.name.substring(0, workingFile.name.lastIndexOf(".")) || "doc";
        return { mode: "sync", blob: await res.blob(), fileName: `${baseName}_edited.pdf` };
      }

      // Step H: Multi-File Batch Mode with Concurrency Limiter
      if (files.length > 1 && values.selectedFormatId !== "merge") {
        const JSZip = (await import("jszip")).default;
        const zip = new JSZip();
        const total = files.length;
        let completed = 0;
        const isServerGotenberg = formatDef.endpoint.startsWith("/api/pdf");
        const limit = isServerGotenberg ? 1 : Math.max(1, Math.min(5, concurrency || 3));
        let nextIdx = 0;

        setJobStatus("PROCESSING");
        setProgress(10);

        async function batchWorker() {
          while (nextIdx < total && !controller.signal.aborted) {
            const i = nextIdx++;
            const curFile = files[i];
            let blob: Blob;

            if (values.selectedFormatId === "png" || values.selectedFormatId === "jpg") {
              const format = values.selectedFormatId === "jpg" ? "jpeg" : "png";
              const buf = await curFile.arrayBuffer();
              const result = await renderPdfPagesToImages(buf, format);
              blob = result.blob;
            } else if (values.selectedFormatId === "txt") {
              const buf = await curFile.arrayBuffer();
              blob = await extractPdfText(buf);
            } else {
              const batchFormData = new FormData();
              batchFormData.append("files", curFile, curFile.name);

              if (values.selectedFormatId === "compress") {
                batchFormData.append("compressionLevel", values.compressionLevel || "recommended");
                if (values.compressionPercent) {
                  batchFormData.append("compressionPercent", String(values.compressionPercent));
                }
              } else if (values.selectedFormatId === "rotate") {
                batchFormData.append("rotateAngle", values.rotateAngle);
              } else if (values.selectedFormatId === "encrypt") {
                batchFormData.append("userPassword", values.password);
                batchFormData.append("ownerPassword", values.password);
              } else if (values.selectedFormatId === "decrypt") {
                batchFormData.append("password", values.password);
              } else if (values.selectedFormatId === "pdfa") {
                batchFormData.append("pdfa", values.pdfaVersion);
              } else if (values.selectedFormatId === "watermark" && values.watermarkText) {
                batchFormData.append("watermarkText", values.watermarkText);
              } else if (values.selectedFormatId === "stamp") {
                if (!stampFile) {
                  throw new Error("Please upload a Stamp PDF file in settings.");
                }
                batchFormData.append("stamp", stampFile, stampFile.name);
                batchFormData.append("stampOpacity", String(values.stampOpacity ?? 0.85));
                batchFormData.append("stampPosition", values.stampPosition || "c");
              }

              const batchRes = await fetch(formatDef.endpoint, {
                method: "POST",
                body: batchFormData,
                signal: controller.signal,
              });

              if (!batchRes.ok) {
                const errBody = await batchRes.text().catch(() => "");
                let detail = `status ${batchRes.status}`;
                try {
                  const parsed = JSON.parse(errBody);
                  if (parsed.error) detail = parsed.error;
                  else if (parsed.message) detail = parsed.message;
                } catch {
                  if (errBody && errBody.length < 250) detail = errBody;
                }
                throw new Error(`Failed to convert "${curFile.name}": ${detail}`);
              }

              blob = await batchRes.blob();
            }

            const base = curFile.name.substring(0, curFile.name.lastIndexOf(".")) || curFile.name;
            const ext =
              values.selectedFormatId === "txt"
                ? ".txt"
                : values.selectedFormatId === "png" || values.selectedFormatId === "jpg"
                  ? blob.type === "application/zip"
                    ? ".zip"
                    : formatDef.extension
                  : formatDef.extension;

            zip.file(`${base}${ext}`, blob);
            completed++;
            setProgress(Math.round((completed / total) * 100));
          }
        }

        await Promise.all(Array.from({ length: Math.min(limit, total) }, () => batchWorker()));
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const baseName = activeFile?.name.substring(0, activeFile.name.lastIndexOf(".")) || "batch";
        return { mode: "sync", blob: zipBlob, fileName: `${baseName}_converted_batch.zip` };
      }

      // Step I0: Large-File Handoff (> 50 MB)
      // presign -> browser PUT directly into S3/MinIO/R2 -> async worker job.
      // This keeps multi-hundred-MB documents out of the Next.js request pipeline.
      if (
        workingFile &&
        workingFile.size > LARGE_FILE_UPLOAD_THRESHOLD_BYTES &&
        LARGE_FILE_OFFLOAD_TOOLS.has(values.selectedFormatId)
      ) {
        const offloadBaseName =
          workingFile.name.substring(0, workingFile.name.lastIndexOf(".")) || workingFile.name;
        const offloadFileName = `${offloadBaseName}${formatDef.extension}`;

        setProgress(2);

        const presigned = await requestPresignedUpload(workingFile);
        await putFileToStorageWithProgress(
          presigned.uploadUrl,
          workingFile,
          controller.signal,
          (uploadPct) => {
            setProgress(Math.max(2, Math.min(70, Math.round(uploadPct * 0.7))));
          }
        );

        // The Stamp tool needs a second document; stage it through the same flow.
        let stampFileKey: string | undefined;
        if (values.selectedFormatId === "stamp") {
          if (!stampFile) {
            throw new Error("Please upload a Stamp PDF file in settings.");
          }
          const stampPresign = await requestPresignedUpload(stampFile);
          await putFileToStorageWithProgress(
            stampPresign.uploadUrl,
            stampFile,
            controller.signal,
            (uploadPct) => {
              setProgress(Math.max(70, Math.min(78, 70 + Math.round(uploadPct * 0.08))));
            }
          );
          stampFileKey = stampPresign.fileKey;
        }

        setProgress(80);

        const jobRes = await fetch("/api/v1/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileKey: presigned.fileKey,
            targetFormat: values.selectedFormatId,
            type: "pdf",
            options: buildPDFJobOptions(values, stampFileKey),
          }),
          signal: controller.signal,
        });

        if (!jobRes.ok) {
          const errBody = await jobRes.text().catch(() => "");
          let detail = `status ${jobRes.status}`;
          try {
            const parsed = JSON.parse(errBody);
            if (parsed.error) detail = parsed.error;
            else if (parsed.message) detail = parsed.message;
          } catch {
            if (errBody && errBody.length < 250) detail = errBody;
          }
          throw new Error(`Failed to queue the large document: ${detail}`);
        }

        const jobJson = await jobRes.json();
        const jobId: string = jobJson.jobId || jobJson.job_id || jobJson.id || "";
        if (!jobId) {
          throw new Error("The server did not return a background job id.");
        }

        setProgress(85);
        return { mode: "async", jobId, fileName: offloadFileName };
      }

      // Step I: Standard Single Document Request
      if (!workingFile) throw new Error("No file available for conversion.");
      const formData = new FormData();
      formData.append("files", workingFile, workingFile.name);

      if (values.selectedFormatId === "compress") {
        formData.append("compressionLevel", values.compressionLevel || "recommended");
        if (values.compressionPercent) {
          formData.append("compressionPercent", String(values.compressionPercent));
        }
      } else if (values.selectedFormatId === "rotate") {
        formData.append("rotateAngle", values.rotateAngle);
      } else if (values.selectedFormatId === "encrypt") {
        formData.append("userPassword", values.password);
        formData.append("ownerPassword", values.password);
      } else if (values.selectedFormatId === "decrypt") {
        formData.append("password", values.password);
      } else if (values.selectedFormatId === "pdfa") {
        formData.append("pdfa", values.pdfaVersion);
      } else if (values.selectedFormatId === "watermark" && values.watermarkText) {
        formData.append("watermarkText", values.watermarkText);
      } else if (values.selectedFormatId === "stamp") {
        if (!stampFile) {
          throw new Error("Please upload a Stamp PDF file in settings.");
        }
        formData.append("stamp", stampFile, stampFile.name);
        formData.append("stampOpacity", String(values.stampOpacity ?? 0.85));
        formData.append("stampPosition", values.stampPosition || "c");
      }

      let requestUrl = formatDef.endpoint;
      if (useQueue) {
        requestUrl += (requestUrl.includes("?") ? "&" : "?") + "forceAsync=true";
        formData.append("forceAsync", "true");
      }

      setProgress(2);
      const xhrRes = await uploadFormDataWithProgress(
        requestUrl,
        formData,
        controller.signal,
        (uploadPct) => {
          const scaled = Math.max(2, Math.min(70, Math.round(uploadPct * 0.7)));
          setProgress(scaled);
        }
      );

      setProgress(75);

      if ((xhrRes.status < 200 || xhrRes.status >= 300) && xhrRes.status !== 202) {
        const errText = await xhrRes.blob.text().catch(() => "Conversion failed");
        let msg = errText;
        try {
          const parsed = JSON.parse(errText);
          if (parsed.error) msg = parsed.error;
          else if (parsed.message) msg = parsed.message;
        } catch {
          if (errText && errText.length < 250) msg = errText;
        }
        throw new Error(msg || `Server error (status ${xhrRes.status})`);
      }

      const baseName = workingFile.name.substring(0, workingFile.name.lastIndexOf(".")) || workingFile.name;
      const finalFileName = `${baseName}${formatDef.extension}`;

      // Handle BullMQ async response
      if (xhrRes.status === 202 || xhrRes.contentType.includes("application/json")) {
        const jsonText = await xhrRes.blob.text();
        const json = JSON.parse(jsonText);
        if (json.mode === "async" && json.jobId) {
          return { mode: "async", jobId: json.jobId, fileName: finalFileName };
        }
      }

      // Synchronous stream response
      return { mode: "sync", blob: xhrRes.blob, fileName: finalFileName };
    },
    onSuccess: (result) => {
      if (result.mode === "sync") {
        completeConversion(result.blob, result.fileName);
        toast.success("Conversion completed!");
      } else if (result.mode === "async") {
        setJobId(result.jobId);
        setJobStatus("QUEUED");
        setProgress(15);
        jobStartedAtRef.current = Date.now();
        setActiveJob({ jobId: result.jobId, fileName: result.fileName });
      }
    },
    onError: (err: any) => {
      if (err.name === "AbortError") {
        console.warn("Conversion cancelled by user.");
        return;
      }
      console.error("PDF conversion error:", err);
      setError(err?.message || "Failed to convert document.");
      toast.error(err?.message || "Conversion failed.");
    },
    onSettled: () => {
      abortControllerRef.current = null;
    },
  });

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setActiveJob(null);
    resetConversion();
    toast.info("Conversion cancelled.");
  }, [resetConversion]);

  return {
    convertDocument: mutation.mutate,
    convertDocumentAsync: mutation.mutateAsync,
    isPending: mutation.isPending || Boolean(activeJob) || stage === "converting",
    error: mutation.error,
    cancel,
  };
}
