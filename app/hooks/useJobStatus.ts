"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/app/lib/api/client";

export interface JobStatusPayload {
  jobId: string;
  status: "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED";
  progress?: number;
  downloadUrl?: string;
  error?: string;
}

/**
 * Plug-and-play real-time job status hook for PDF, Image, and Media studios.
 * Uses Server-Sent Events (/api/jobs/:id/events) with automatic polling fallback.
 */
export function useJobStatus(jobId: string | null) {
  const [sseData, setSseData] = useState<JobStatusPayload | null>(null);
  const [sseFailed, setSseFailed] = useState(false);

  useEffect(() => {
    if (!jobId) {
      setSseData(null);
      setSseFailed(false);
      return;
    }

    if (typeof EventSource === "undefined") {
      setSseFailed(true);
      return;
    }

    let closed = false;
    const es = new EventSource(`/api/jobs/${jobId}/events`, { withCredentials: true });

    const onStatus = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as JobStatusPayload;
        setSseData(parsed);
        if (parsed.status === "COMPLETED" || parsed.status === "FAILED") {
          closed = true;
          es.close();
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };

    es.addEventListener("status", onStatus);
    es.onerror = () => {
      if (!closed) {
        setSseFailed(true);
        es.close();
      }
    };

    return () => {
      closed = true;
      es.removeEventListener("status", onStatus);
      es.close();
    };
  }, [jobId]);

  const isTerminal = sseData?.status === "COMPLETED" || sseData?.status === "FAILED";

  const { data: polledData, error: pollError } = useQuery<JobStatusPayload | null>({
    queryKey: ["job-status-fallback", jobId],
    queryFn: async ({ signal }) => {
      if (!jobId) return null;
      return apiRequest<JobStatusPayload>(`/api/jobs/${jobId}/status`, { signal });
    },
    enabled: Boolean(jobId) && sseFailed && !isTerminal,
    retry: 2,
    refetchInterval: (query) => {
      const st = query.state.data?.status;
      if (st === "COMPLETED" || st === "FAILED") return false;
      return 1200;
    },
    refetchIntervalInBackground: true,
  });

  return {
    data: sseData ?? polledData ?? null,
    error: pollError,
  };
}
