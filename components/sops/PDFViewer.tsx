"use client";

import { Document, Page, pdfjs } from "react-pdf";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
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
  return (
    <div className="flex-1 bg-stone-50 rounded-lg shadow-inner border border-stone-200 overflow-hidden flex flex-col relative">
      <div className="flex-1 overflow-auto flex justify-center p-4">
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
              <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading Document...
            </div>
          }
          error={
            <div className="text-red-500 p-4 bg-red-50 rounded-lg border border-red-100">
              Couldn't load this PDF. Try again, or switch to another format above.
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

      {/* Pagination Controls */}
      <div className="bg-white border-t border-stone-200 p-3 flex items-center justify-center z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="flex items-center gap-4 bg-stone-50 border border-stone-100 p-1.5 rounded shadow-sm">
          <button
            onClick={() => handlePageChange(pageNumber - 1)}
            disabled={pageNumber <= 1}
            className="flex items-center px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-700 rounded-lg disabled:opacity-50 disabled:hover:bg-white transition-colors shadow-sm text-sm font-semibold border border-stone-100"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Prev
          </button>
          
          <div className="flex items-center gap-2 px-2">
            <span className="text-xs font-semibold text-stone-600 uppercase tracking-wide">
              Page {pageNumber} of {numPages || '-'}
            </span>
            {isUpdatingProgress && <Loader2 className="w-3 h-3 animate-spin text-brand-700" />}
          </div>

          <button
            onClick={() => handlePageChange(pageNumber + 1)}
            disabled={pageNumber >= numPages || numPages === 0}
            className="flex items-center px-3 py-1.5 bg-brand-700 hover:bg-brand-800 text-white rounded-lg disabled:opacity-50 disabled:hover:bg-brand-700 transition-colors shadow-sm text-sm font-semibold"
          >
            Next <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>
    </div>
  );
}
