import { Metadata } from "next";
import { Suspense } from "react";
import PDFStudio from "@/components/studios/PDFStudio";
import { StudioLoadingFallback } from "@/lib/components/ui/loaders";

export const metadata: Metadata = {
  title: "Document & PDF Studio — Online Converter & PDF Tools | ConvertIt",
  description:
    "Professional online Document & PDF Studio. Convert PDF to Word (DOCX), Excel (XLSX), PowerPoint (PPTX), PNG, JPG, HTML, and Markdown. Compress, merge, split, rotate, watermark, and secure documents.",
  keywords: [
    "PDF converter",
    "PDF studio",
    "PDF to Word",
    "PDF to Excel",
    "compress PDF",
    "merge PDF",
    "split PDF",
    "rotate PDF",
    "online PDF tools",
  ],
};

export default function PDFStudioPage() {
  return (
    <Suspense fallback={<StudioLoadingFallback label="Loading PDF Studio..." accent="red" />}>
      <PDFStudio />
    </Suspense>
  );
}
