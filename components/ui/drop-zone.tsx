"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";

/** Click or drop to choose files. */
export function DropZone({
  label,
  hint,
  accept,
  multiple = false,
  disabled = false,
  onFiles,
}: {
  label: string;
  hint: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        aria-label={label}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ""; // So the same file can be chosen again after a fix.
          if (files.length) onFiles(files);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const files = Array.from(e.dataTransfer.files);
          if (files.length && !disabled) onFiles(multiple ? files : files.slice(0, 1));
        }}
        className={cn(
          "flex w-full items-center gap-3 rounded-md border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-left transition-colors hover:border-brand-700 hover:bg-brand-50 disabled:opacity-60",
          over && "border-brand-700 bg-brand-50",
        )}
      >
        <Upload className="h-5 w-5 shrink-0 text-brand-700" aria-hidden />
        <span className="min-w-0">
          <span className="block text-sm font-medium text-stone-900">{label}</span>
          <span className="block text-[13px] text-stone-600">{hint}</span>
        </span>
      </button>
    </>
  );
}
