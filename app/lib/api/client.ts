/**
 * Plug-and-play API client for both authenticated and guest users.
 * Handles credentials, AbortController signals, upload progress, and unified error parsing.
 */

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function parseApiErrorMessage(rawText: string, status: number): Promise<ApiError> {
  const trimmed = rawText.trim();
  if (trimmed) {
    try {
      const parsed = JSON.parse(trimmed);
      const msg =
        parsed?.error?.message ||
        (typeof parsed?.error === "string" ? parsed.error : "") ||
        parsed?.message;
      if (msg) {
        return new ApiError(msg, status, parsed?.code);
      }
    } catch {
      if (trimmed.length < 250) {
        return new ApiError(trimmed, status);
      }
    }
  }
  return new ApiError(`Request failed (status ${status})`, status);
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: BodyInit | Record<string, unknown>;
}

/**
 * Unified JSON/HTTP request helper for guest & authenticated users.
 */
export async function apiRequest<T = unknown>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, headers, ...rest } = options;
  const isPlainObject =
    body !== undefined &&
    typeof body === "object" &&
    !(body instanceof FormData) &&
    !(body instanceof Blob) &&
    !(body instanceof URLSearchParams);

  const res = await fetch(url, {
    credentials: "include",
    ...rest,
    headers: {
      ...(isPlainObject ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: isPlainObject ? JSON.stringify(body) : (body as BodyInit | undefined),
  });

  if (!res.ok) {
    const raw = await res.text().catch(() => "");
    throw await parseApiErrorMessage(raw, res.status);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}

export interface FormUploadResult {
  status: number;
  contentType: string;
  blob: Blob;
}

/**
 * Unified FormData upload with AbortSignal + live upload progress (0-100%).
 * Returns either a binary Blob or 202 async JSON payload.
 */
export function apiPostFormForBlob(
  url: string,
  formData: FormData,
  opts: { signal?: AbortSignal; onUploadProgress?: (pct: number) => void } = {}
): Promise<FormUploadResult> {
  const { signal, onUploadProgress } = opts;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.withCredentials = true;
    xhr.responseType = "blob";

    const onAbort = () => xhr.abort();
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (event) => {
      if (onUploadProgress && event.lengthComputable && event.total > 0) {
        onUploadProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = async () => {
      signal?.removeEventListener("abort", onAbort);
      const contentType = xhr.getResponseHeader("content-type") || "";
      if ((xhr.status < 200 || xhr.status >= 300) && xhr.status !== 202) {
        const raw = await (xhr.response as Blob)?.text().catch(() => "");
        reject(await parseApiErrorMessage(raw || "", xhr.status));
        return;
      }
      resolve({ status: xhr.status, contentType, blob: xhr.response });
    };

    xhr.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      reject(new ApiError("Network error while uploading document.", 0));
    };

    xhr.onabort = () => {
      signal?.removeEventListener("abort", onAbort);
      reject(new DOMException("Aborted", "AbortError"));
    };

    xhr.send(formData);
  });
}
