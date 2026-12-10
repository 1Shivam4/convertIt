import { PDFConverterFormValues } from "@/app/lib/schemas/pdfConverterSchema";
import { apiRequest } from "@/app/lib/api/client";

// Documents above 9 MB skip the Next.js proxy entirely (staying safely under Next.js's
// 10 MB middleware limit including multipart headers): the browser PUTs directly to S3/MinIO/R2.
export const LARGE_FILE_UPLOAD_THRESHOLD_BYTES = 9 * 1024 * 1024;

// Tools the background worker can run against a bucket-staged file.
export const LARGE_FILE_OFFLOAD_TOOLS = new Set<string>([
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

export interface PresignedUpload {
  uploadUrl: string;
  fileKey: string;
}

export function uploadFormDataWithProgress(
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

export async function requestPresignedUpload(
  file: File,
  signal?: AbortSignal
): Promise<PresignedUpload> {
  const json = await apiRequest<Record<string, string>>("/api/v1/storage/presign", {
    method: "POST",
    body: {
      filename: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
    },
    signal,
  });

  const uploadUrl = json.uploadUrl || json.upload_url || "";
  const fileKey = json.fileKey || json.file_key || "";
  if (!uploadUrl || !fileKey) {
    throw new Error("Storage did not return an upload URL. Please retry.");
  }
  return { uploadUrl, fileKey };
}

export function putFileToStorageWithProgress(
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
export function buildPDFJobOptions(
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
