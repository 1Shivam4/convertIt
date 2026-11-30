"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { History, ArrowLeft, CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react";
import { useSession } from "@/app/lib/auth-client";

interface JobRecord {
  id: string;
  sourceFormat?: string;
  targetFormat?: string;
  input_format?: string;
  output_format?: string;
  status: string;
  createdAt: string;
  created_at?: string;
  conversions?: { engine?: string }[];
  files?: { id: string }[];
}

export default function JobHistoryPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/sign-in");
      return;
    }

    if (session) {
      fetch("/api/jobs")
        .then((res) => res.json())
        .then((data) => {
          if (data?.jobs) {
            setJobs(data.jobs);
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [session, isPending, router]);

  if (isPending || loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 text-rose-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-2xl font-bold text-white">Job History</h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Full record of all your file conversion requests
          </p>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="p-12 bg-[#131722]/50 border border-white/10 rounded-2xl text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-500">
            <History className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-white">
            No jobs recorded
          </h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
            You haven&apos;t run any file conversion jobs under this account
            yet.
          </p>
          <Link
            href="/"
            className="inline-block mt-2 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Start Converting
          </Link>
        </div>
      ) : (
        <div className="bg-[#131722]/80 border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-white/5 text-xs text-slate-400 uppercase tracking-wider border-b border-white/10">
                <tr>
                  <th className="px-5 py-3.5">Job ID</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Source → Target</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Engine</th>
                  <th className="px-5 py-3.5">Files</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {jobs.map((job) => {
                  const src = job.sourceFormat || job.input_format || "file";
                  const tgt = job.targetFormat || job.output_format || "file";
                  const dateStr = job.createdAt || job.created_at;
                  const isCompleted = job.status?.toUpperCase() === "COMPLETED";
                  const isFailed = job.status?.toUpperCase() === "FAILED";
                  const isQueued = job.status?.toUpperCase() === "QUEUED" || job.status?.toLowerCase() === "pending";

                  return (
                    <tr
                      key={job.id}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs text-slate-400">
                        {job.id.substring(0, 12)}…
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-400">
                        {dateStr
                          ? new Date(dateStr).toLocaleString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap font-medium text-white">
                        <span className="uppercase text-slate-400">{src}</span>
                        <span className="mx-2 text-slate-600">→</span>
                        <span className="uppercase text-red-400">{tgt}</span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isCompleted
                              ? "bg-green-500/10 text-green-400 border border-green-500/20"
                              : isFailed
                                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                          }`}
                        >
                          {isCompleted && <CheckCircle2 className="w-3 h-3" />}
                          {isFailed && <XCircle className="w-3 h-3" />}
                          {isQueued && <Clock className="w-3 h-3 animate-pulse" />}
                          {job.status?.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-400">
                        {job.conversions?.[0]?.engine || "N/A"}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-400">
                        {job.files ? `${job.files.length} file${job.files.length === 1 ? "" : "s"}` : "1 file"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
