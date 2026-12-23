"use client";

import { useEffect, useRef } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// Bundle the worker with the app instead of loading it from unpkg.com, so the
// viewer doesn't depend on a third-party CDN being reachable.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

interface PDFViewerProps {
  file: string;
  numPages: number;
  pageNumber: number;
  windowWidth: number;
  isUpdatingProgress: boolean;
  onDocumentLoadSuccess: (info: { numPages: number }) => void;
  handlePageChange: (newPage: number) => void;
}

export default function PDFViewer({
  file,
  numPages,
  pageNumber,
  windowWidth,
  isUpdatingProgress,
  onDocumentLoadSuccess,
  handlePageChange
}: PDFViewerProps) {
  const scroller = useRef<HTMLDivElement>(null);
  // A new page starts at its top, not where the last one was scrolled to.
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
  }, [pageNumber]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-stone-100">
      <div ref={scroller} className="flex flex-1 justify-center overflow-auto p-2 sm:p-4">
        <Document
          file={
            file?.startsWith("http://localhost") ||
            file?.startsWith("http://127.0.0.1")
              ? file
              : file?.replace("http://", "https://")
          }
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={(err) => console.error("PDF load failed:", err)}
          loading={
            <div className="flex items-center justify-center h-full text-stone-400">
              <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading the document...
            </div>
          }
          error={
            <div className="text-red-500 p-4 bg-red-50 rounded-lg border border-red-100">
              Couldn&apos;t load this PDF. Try again, or switch to another format above.
            </div>
          }
        >
          {numPages > 0 && (
            <Page 
              pageNumber={pageNumber} 
              className="shadow-sm rounded-lg overflow-hidden bg-white"
              renderTextLayer={true}
              renderAnnotationLayer={true}
              width={windowWidth}
            />
          )}
        </Document>
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-stone-200 bg-white p-2.5">
        <Button
          variant="outline"
          className="h-11 rounded-md px-4 sm:h-10"
          onClick={() => handlePageChange(pageNumber - 1)}
          disabled={pageNumber <= 1}
        >
          <ChevronLeft aria-hidden /> Previous
        </Button>
        <span className="flex items-center gap-2 text-sm text-stone-600" aria-live="polite">
          Page {pageNumber} of {numPages || "-"}
          {isUpdatingProgress && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        </span>
        <Button
          className="h-11 rounded-md px-4 sm:h-10"
          onClick={() => handlePageChange(pageNumber + 1)}
          disabled={pageNumber >= numPages || numPages === 0}
        >
          Next <ChevronRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}
