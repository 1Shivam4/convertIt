const GOTENBERG_URL = process.env.GOTENBERG_URL;

if (!GOTENBERG_URL) {
  throw new Error("GOTENBERG_URL is not configured");
}

/**
 * Strict whitelist of allowed Gotenberg endpoints to prevent SSRF and arbitrary proxying.
 */
const ALLOWED_GOTENBERG_PATHS = new Set([
  "/convert",
  "/health",
  "/forms/libreoffice/convert",
  "/forms/pdfengines/convert",
  "/forms/pdfengines/watermark",
  "/forms/pdfengines/split",
  "/forms/pdfengines/stamp",
  "/forms/pdfengines/rotate",
  "/forms/pdfengines/metadata/write",
  "/forms/pdfengines/metadata/read",
  "/forms/pdfengines/optimize",
  "/forms/pdfengines/merge",
  "/forms/pdfengines/encrypt",
  "/forms/pdfengines/flatten",
  "/forms/chromium/convert/markdown",
  "/forms/chromium/convert/html",
]);

export async function proxyToGotenberg(req: Request, defaultPath = "/") {
  try {
    const url = new URL(req.url);
    const targetParam = url.searchParams.get("target") || undefined;
    const targetHeader = req.headers.get("x-gotenberg-path") || undefined;
    const rawPath = targetHeader ?? targetParam ?? defaultPath;

    // Normalize path to prevent path traversal (e.g. /forms/libreoffice/convert/../../admin)
    const normalizedPath = new URL(rawPath, "http://localhost").pathname;

    if (!ALLOWED_GOTENBERG_PATHS.has(normalizedPath)) {
      return new Response(
        JSON.stringify({ error: `Forbidden conversion target: "${normalizedPath}" is not an allowed Gotenberg endpoint.` }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const target = new URL(normalizedPath, GOTENBERG_URL).toString();

    const headers = new Headers(req.headers);
    headers.delete("host");

    const res = await fetch(target, {
      method: req.method,
      headers,
      body:
        req.method === "GET" || req.method === "HEAD" ? undefined : req.body,
      duplex: "half",
    } as RequestInit & { duplex: string });

    const resHeaders = Object.fromEntries(res.headers.entries());
    return new Response(res.body, { status: res.status, headers: resHeaders });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    return new Response(
      JSON.stringify({
        error: `Gotenberg conversion engine is offline at ${GOTENBERG_URL}. (${msg}). Start container: docker compose up -d`,
      }),
      {
        status: 502,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

export { GOTENBERG_URL };
