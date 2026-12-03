"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { UseFormSetValue, UseFormWatch } from "react-hook-form";
import { PDFConverterFormValues } from "@/app/lib/schemas/pdfConverterSchema";
import { SpinnerLoader } from "@/lib/components/ui/loaders";

interface PDFSpecialToolPanelsProps {
  selectedFormatId: string;
  activeFile: File | null;
  setValue: UseFormSetValue<PDFConverterFormValues>;
  watch: UseFormWatch<PDFConverterFormValues>;
}

interface InspectInfo {
  version: string;
  pageCount: number;
  title?: string;
  encrypted?: boolean;
}

export default function PDFSpecialToolPanels({
  selectedFormatId,
  activeFile,
  setValue,
  watch,
}: PDFSpecialToolPanelsProps) {
  const pageSize = watch("pageSize") || "A4";
  const orientation = watch("orientation") || "portrait";
  const margin = watch("margin") || "small";
  const fit = watch("fit") || "contain";

  // Edit PDF local builder state synced into editOperationsJson
  const [inspectInfo, setInspectInfo] = useState<InspectInfo | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [deletePagesInput, setDeletePagesInput] = useState("");
  const [rotatePagesInput, setRotatePagesInput] = useState("1");
  const [rotateDeg, setRotateDeg] = useState<"90" | "180" | "270">("90");
  const [enableRotate, setEnableRotate] = useState(true);
  const [overlayText, setOverlayText] = useState("");
  const [overlayPos, setOverlayPos] = useState("tr");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaAuthor, setMetaAuthor] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  // Auto-inspect PDF when Edit PDF is active
  useEffect(() => {
    if (selectedFormatId !== "edit" || !activeFile) {
      setInspectInfo(null);
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const fd = new FormData();
    fd.append("file", activeFile, activeFile.name);
    setInspecting(true);

    fetch("/api/v1/pdf/inspect", { method: "POST", body: fd, signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.pageCount === "number") setInspectInfo(data);
      })
      .catch(() => {})
      .finally(() => setInspecting(false));

    return () => controller.abort();
  }, [selectedFormatId, activeFile]);

  const parseIntList = useCallback((raw: string): number[] => {
    return raw
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 1);
  }, []);

  // Build operations JSON whenever Edit controls change
  useEffect(() => {
    if (selectedFormatId !== "edit") return;
    const ops: Array<Record<string, unknown>> = [];

    const delPages = parseIntList(deletePagesInput);
    if (delPages.length > 0) {
      ops.push({ type: "delete", pages: delPages });
    }
    if (enableRotate) {
      const rotPages = parseIntList(rotatePagesInput);
      ops.push({
        type: "rotate",
        pages: rotPages.length > 0 ? rotPages : [1],
        angle: parseInt(rotateDeg, 10),
      });
    }
    if (overlayText.trim()) {
      ops.push({
        type: "text_overlay",
        pages: [1],
        text: overlayText.trim(),
        fontSize: 16,
        position: overlayPos,
        color: "#DC2626",
      });
    }
    if (metaTitle.trim() || metaAuthor.trim()) {
      ops.push({
        type: "metadata",
        title: metaTitle.trim(),
        author: metaAuthor.trim(),
      });
    }

    setValue("editOperationsJson", JSON.stringify(ops), { shouldValidate: true });
  }, [
    selectedFormatId,
    deletePagesInput,
    enableRotate,
    rotatePagesInput,
    rotateDeg,
    overlayText,
    overlayPos,
    metaTitle,
    metaAuthor,
    parseIntList,
    setValue,
  ]);

  if (selectedFormatId === "images-to-pdf") {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Page Size</label>
            <select
              value={pageSize}
              onChange={(e) => setValue("pageSize", e.target.value as "A4" | "Letter" | "Fit")}
              className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
              <option value="Fit">Fit to Image</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Orientation</label>
            <select
              value={orientation}
              onChange={(e) => setValue("orientation", e.target.value as "portrait" | "landscape")}
              className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Margin</label>
            <select
              value={margin}
              onChange={(e) => setValue("margin", e.target.value as "none" | "small" | "normal")}
              className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
            >
              <option value="none">None (0 mm)</option>
              <option value="small">Small (10 mm)</option>
              <option value="normal">Normal (20 mm)</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Image Fit</label>
            <select
              value={fit}
              onChange={(e) => setValue("fit", e.target.value as "contain" | "cover")}
              className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
            >
              <option value="contain">Contain (Full)</option>
              <option value="cover">Cover (Crop)</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  if (selectedFormatId === "edit") {
    return (
      <div className="space-y-3">
        {inspecting ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <SpinnerLoader size="sm" accent="red" />
            <span>Inspecting PDF structure...</span>
          </div>
        ) : inspectInfo ? (
          <div className="px-2.5 py-1.5 rounded-lg bg-muted/50 border border-border text-[11px] font-mono text-muted-foreground">
            PDF v{inspectInfo.version} · {inspectInfo.pageCount} page{inspectInfo.pageCount === 1 ? "" : "s"}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label className="flex items-center justify-between text-xs font-medium text-foreground cursor-pointer">
            <span>Rotate Pages</span>
            <input
              type="checkbox"
              checked={enableRotate}
              onChange={(e) => setEnableRotate(e.target.checked)}
              className="toggle toggle-error toggle-xs"
            />
          </label>
          {enableRotate && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={rotatePagesInput}
                onChange={(e) => setRotatePagesInput(e.target.value)}
                placeholder="Pages e.g. 1, 2"
                className="bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
              />
              <select
                value={rotateDeg}
                onChange={(e) => setRotateDeg(e.target.value as "90" | "180" | "270")}
                className="bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
              >
                <option value="90">90° CW</option>
                <option value="180">180°</option>
                <option value="270">270° CW</option>
              </select>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Delete Pages (optional)</label>
          <input
            type="text"
            value={deletePagesInput}
            onChange={(e) => setDeletePagesInput(e.target.value)}
            placeholder="e.g. 2, 4"
            className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            value={overlayText}
            onChange={(e) => setOverlayText(e.target.value)}
            placeholder="Text stamp (optional)"
            className="col-span-2 bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
          />
          <select
            value={overlayPos}
            onChange={(e) => setOverlayPos(e.target.value)}
            className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs text-foreground"
          >
            <option value="tr">Top Right</option>
            <option value="tl">Top Left</option>
            <option value="c">Center</option>
            <option value="br">Bottom Right</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            placeholder="PDF Title (optional)"
            className="bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
          />
          <input
            type="text"
            value={metaAuthor}
            onChange={(e) => setMetaAuthor(e.target.value)}
            placeholder="Author (optional)"
            className="bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground"
          />
        </div>
      </div>
    );
  }

  return null;
}
