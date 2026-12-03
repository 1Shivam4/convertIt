"use client";

import { Loader2 } from "lucide-react";

interface SpinnerLoaderProps {
  size?: "sm" | "md" | "lg";
  accent?: "red" | "indigo" | "current";
  className?: string;
}

const sizeMap = {
  sm: "w-4 h-4",
  md: "w-6 h-6",
  lg: "w-8 h-8",
};

const accentMap = {
  red: "text-red-500",
  indigo: "text-indigo-500",
  current: "text-current",
};

/** Reusable inline spinner for buttons, cards, and async panels. */
export function SpinnerLoader({
  size = "sm",
  accent = "current",
  className = "",
}: SpinnerLoaderProps) {
  return (
    <Loader2
      className={`animate-spin shrink-0 ${sizeMap[size]} ${accentMap[accent]} ${className}`.trim()}
      aria-hidden="true"
    />
  );
}

interface StudioLoadingFallbackProps {
  label?: string;
  accent?: "red" | "indigo";
}

/** Full-area loading fallback for Suspense boundaries and studio routes. */
export function StudioLoadingFallback({
  label = "Loading Studio...",
  accent = "red",
}: StudioLoadingFallbackProps) {
  return (
    <div className="w-full h-full min-h-[240px] flex items-center justify-center bg-background text-muted-foreground">
      <div className="flex flex-col items-center gap-3">
        <SpinnerLoader size="lg" accent={accent} />
        <p className="text-xs font-mono">{label}</p>
      </div>
    </div>
  );
}

interface ButtonLoaderProps {
  label: string;
}

/** Consistent inline button loading state. */
export function ButtonLoader({ label }: ButtonLoaderProps) {
  return (
    <span className="inline-flex items-center justify-center gap-2">
      <SpinnerLoader size="sm" accent="current" />
      <span>{label}</span>
    </span>
  );
}
