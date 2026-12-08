"use client";

import { useRef } from "react";
import { X, FileUp, Trash2 } from "lucide-react";
import { UseFormRegister, UseFormSetValue, UseFormWatch, FieldErrors } from "react-hook-form";
import { PDFConverterFormValues } from "@/app/lib/schemas/pdfConverterSchema";
import { usePDFConversionStore } from "@/app/store/usePDFConversionStore";
import { formatFileSize } from "@/app/lib/plans";
import PDFSpecialToolPanels from "./PDFSpecialToolPanels";

interface PDFSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFormatId: string;
  selectedFormatName: string;
  activeFile: File | null;
  totalSizeBytes?: number;
  register: UseFormRegister<PDFConverterFormValues>;
  setValue: UseFormSetValue<PDFConverterFormValues>;
  watch: UseFormWatch<PDFConverterFormValues>;
  errors: FieldErrors<PDFConverterFormValues>;
  onApplyAndConvert: () => void;
}

export default function PDFSettingsModal({
  isOpen,
  onClose,
  selectedFormatId,
  selectedFormatName,
  activeFile,
  totalSizeBytes = 0,
  register,
  setValue,
  watch,
  errors,
  onApplyAndConvert,
}: PDFSettingsModalProps) {
  const { stampFile, setStampFile } = usePDFConversionStore();
  const stampInputRef = useRef<HTMLInputElement>(null);
  const markupInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const rotateAngle = watch("rotateAngle");
  const pdfaVersion = watch("pdfaVersion");
  const compressionLevel = watch("compressionLevel") ?? "recommended";
  const splitMode = watch("splitMode") ?? "range";
  const splitEveryN = watch("splitEveryN") ?? 2;
  const stampOpacity = watch("stampOpacity") ?? 0.85;
  const stampPosition = watch("stampPosition") ?? "c";
  const baseBytes = totalSizeBytes || activeFile?.size || 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-card border border-border rounded-2xl p-5 shadow-2xl space-y-4 text-card-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h3 className="text-sm font-bold text-foreground">Configure · {selectedFormatName}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 max-h-[60vh] overflow-y-auto studio-scrollbar pr-1">
          {selectedFormatId === "compress" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">Compression Level</label>
                {baseBytes > 0 && (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Input: {formatFileSize(baseBytes)}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {(
                  [
                    {
                      id: "extreme",
                      title: "Extreme Compression",
                      desc: "Less quality, high compression (~72–100 DPI)",
                      pct: 80,
                    },
                    {
                      id: "recommended",
                      title: "Recommended Compression",
                      desc: "Good quality, strong compression (~150 DPI)",
                      pct: 55,
                      badge: "Recommended",
                    },
                    {
                      id: "low",
                      title: "Low Compression",
                      desc: "High quality, less compression (~250–300 DPI)",
                      pct: 25,
                    },
                  ] as const
                ).map((lvl) => {
                  const isSelected = compressionLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        setValue("compressionLevel", lvl.id, { shouldValidate: true });
                        setValue("compressionPercent", lvl.pct, { shouldValidate: true });
                      }}
                      className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "bg-red-500/10 border-red-500 ring-1 ring-red-500/40"
                          : "bg-secondary/40 border-border hover:bg-accent"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-foreground">{lvl.title}</span>
                          {"badge" in lvl && lvl.badge && (
                            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-bold uppercase">
                              {lvl.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{lvl.desc}</p>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                          isSelected ? "border-red-500" : "border-muted-foreground/40"
                        }`}
                      >
                        {isSelected && <span className="w-2 h-2 rounded-full bg-red-500" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedFormatId === "rotate" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Rotation Angle</label>
              <div className="grid grid-cols-3 gap-2">
                {(["90", "180", "270"] as const).map((angle) => (
                  <button
                    key={angle}
                    type="button"
                    onClick={() => setValue("rotateAngle", angle, { shouldValidate: true })}
                    className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      rotateAngle === angle
                        ? "bg-red-600 text-white border-red-500"
                        : "bg-secondary text-foreground border-border"
                    }`}
                  >
                    {angle}°
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedFormatId === "split" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Split Mode</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "range", label: "Extract Range" },
                      { id: "every_n", label: "Every N Pages" },
                      { id: "each_page", label: "Every Page" },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setValue("splitMode", mode.id, { shouldValidate: true })}
                      className={`py-2 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        splitMode === mode.id
                          ? "bg-red-600 text-white border-red-500"
                          : "bg-secondary text-foreground border-border"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {splitMode === "range" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Page Range</label>
                  <input
                    type="text"
                    {...register("splitSpan")}
                    placeholder="e.g. 1-3, 5, 8-10"
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground"
                  />
                  {errors.splitSpan && <p className="text-xs text-red-500">{errors.splitSpan.message}</p>}
                </div>
              )}

              {splitMode === "every_n" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Pages Per Split File</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={splitEveryN}
                    onChange={(e) =>
                      setValue("splitEveryN", Math.max(1, parseInt(e.target.value, 10) || 1), {
                        shouldValidate: true,
                      })
                    }
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Splits the document into chunks of {splitEveryN} page{splitEveryN > 1 ? "s" : ""} inside a ZIP archive.
                  </p>
                </div>
              )}

              {splitMode === "each_page" && (
                <p className="text-xs text-muted-foreground p-3 rounded-xl bg-muted/40 border border-border">
                  Extracts every single page into its own separate PDF file inside a ZIP archive.
                </p>
              )}
            </div>
          )}

          {selectedFormatId === "watermark" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Watermark Text</label>
              <input
                type="text"
                {...register("watermarkText")}
                placeholder="CONFIDENTIAL"
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground"
              />
              {errors.watermarkText && <p className="text-xs text-red-500">{errors.watermarkText.message}</p>}
            </div>
          )}

          {(selectedFormatId === "encrypt" || selectedFormatId === "decrypt") && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">PDF Password</label>
              <input
                type="password"
                {...register("password")}
                placeholder="Enter password..."
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground"
              />
              {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
            </div>
          )}

          {selectedFormatId === "pdfa" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Archival Standard</label>
              <div className="grid grid-cols-3 gap-2">
                {(["PDF/A-1b", "PDF/A-2b", "PDF/A-3b"] as const).map((ver) => (
                  <button
                    key={ver}
                    type="button"
                    onClick={() => setValue("pdfaVersion", ver, { shouldValidate: true })}
                    className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      pdfaVersion === ver
                        ? "bg-red-600 text-white border-red-500"
                        : "bg-secondary text-foreground border-border"
                    }`}
                  >
                    {ver}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedFormatId === "html-to-pdf" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">HTML Source</label>
                <button
                  type="button"
                  onClick={() => markupInputRef.current?.click()}
                  className="text-[11px] font-semibold text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <FileUp className="w-3 h-3" />
                  <span>Load .html file</span>
                </button>
              </div>
              <input
                ref={markupInputRef}
                type="file"
                accept=".html,.htm,.txt"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const txt = await f.text();
                    setValue("htmlContent", txt, { shouldValidate: true });
                  }
                  e.target.value = "";
                }}
                className="hidden"
              />
              <textarea
                {...register("htmlContent")}
                rows={6}
                placeholder="<h1>Hello World</h1>"
                className="w-full bg-background border border-border rounded-lg p-2.5 text-xs font-mono text-foreground"
              />
              {errors.htmlContent && (
                <p className="text-xs text-red-500">{errors.htmlContent.message}</p>
              )}
            </div>
          )}

          {selectedFormatId === "stamp" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Stamp File (PDF, PNG, or JPG)</label>
                <input
                  ref={stampInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    if (picked) setStampFile(picked);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                {stampFile ? (
                  <div className="p-3 rounded-xl bg-muted/40 border border-border flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{stampFile.name}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        {formatFileSize(stampFile.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStampFile(null)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                      title="Remove stamp PDF"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => stampInputRef.current?.click()}
                    className="w-full py-4 px-3 rounded-xl border-2 border-dashed border-border hover:border-red-500/50 hover:bg-red-500/5 text-xs font-semibold text-muted-foreground hover:text-red-500 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <FileUp className="w-4 h-4" />
                    <span>Upload Stamp (PDF, PNG, JPG)</span>
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Position</label>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: "c", label: "Center" },
                      { id: "tl", label: "Top L" },
                      { id: "tr", label: "Top R" },
                      { id: "bl", label: "Bot L" },
                      { id: "br", label: "Bot R" },
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setValue("stampPosition", pos.id, { shouldValidate: true })}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        stampPosition === pos.id
                          ? "bg-red-600 text-white border-red-500"
                          : "bg-secondary text-foreground border-border"
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-foreground">Opacity</label>
                  <span className="font-mono text-xs font-bold text-red-500">
                    {Math.round(stampOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={stampOpacity}
                  onChange={(e) =>
                    setValue("stampOpacity", parseFloat(e.target.value), { shouldValidate: true })
                  }
                  className="range range-error range-xs w-full cursor-pointer"
                />
              </div>
            </div>
          )}

          {selectedFormatId === "markdown-to-pdf" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">Markdown Source</label>
                <button
                  type="button"
                  onClick={() => markupInputRef.current?.click()}
                  className="text-[11px] font-semibold text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <FileUp className="w-3 h-3" />
                  <span>Load .md file</span>
                </button>
              </div>
              <input
                ref={markupInputRef}
                type="file"
                accept=".md,.markdown,.txt"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const txt = await f.text();
                    setValue("markdownContent", txt, { shouldValidate: true });
                  }
                  e.target.value = "";
                }}
                className="hidden"
              />
              <textarea
                {...register("markdownContent")}
                rows={6}
                placeholder="# Document Title"
                className="w-full bg-background border border-border rounded-lg p-2.5 text-xs font-mono text-foreground"
              />
              {errors.markdownContent && (
                <p className="text-xs text-red-500">{errors.markdownContent.message}</p>
              )}
            </div>
          )}

          <PDFSpecialToolPanels
            selectedFormatId={selectedFormatId}
            activeFile={activeFile}
            setValue={setValue}
            watch={watch}
          />

          {![
            "compress",
            "rotate",
            "split",
            "watermark",
            "encrypt",
            "decrypt",
            "pdfa",
            "html-to-pdf",
            "markdown-to-pdf",
            "images-to-pdf",
            "edit",
            "stamp",
          ].includes(selectedFormatId) && (
            <p className="text-xs text-muted-foreground leading-relaxed">
              No extra configuration required for <strong>{selectedFormatName}</strong>. Drop your files and click Convert.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-border bg-secondary text-xs font-semibold text-foreground cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onApplyAndConvert}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
          >
            Convert Now
          </button>
        </div>
      </div>
    </div>
  );
}
