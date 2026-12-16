"use client";

import * as React from "react";
import { Upload, FileText, Headphones, Video, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface FilePickerProps {
  id?: string;
  name?: string;
  accept?: string;
  onChange: (file: File | null) => void;
  value?: File | null;
  className?: string;
  error?: string;
  placeholder?: string;
}

function getFileIcon(file: File) {
  const type = file.type || "";
  const name = file.name.toLowerCase();
  if (type.startsWith("video/") || /\.(mp4|webm|mov)$/.test(name)) {
    return <Video className="h-5 w-5" />;
  }
  if (type.startsWith("audio/") || /\.(mp3|wav|m4a|ogg|aac)$/.test(name)) {
    return <Headphones className="h-5 w-5" />;
  }
  return <FileText className="h-5 w-5" />;
}

export function FilePicker({
  id,
  name,
  accept,
  onChange,
  value,
  className,
  error,
  placeholder,
}: FilePickerProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    onChange(file);
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onChange(null);
  };

  return (
    <div className={cn("group relative", className)}>
      <input
        type="file"
        id={id}
        name={name}
        accept={accept}
        ref={inputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      <div
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex min-h-[88px] cursor-pointer flex-col items-center justify-center rounded border-2 border-dashed border-stone-200 bg-stone-50/50 p-4 transition-all hover:border-brand-700 hover:bg-brand-700/5",
          value && "border-brand-700 bg-brand-700/5",
          error && "border-red-500 bg-red-50"
        )}
      >
        {!value ? (
          <>
            <div className="mb-2 rounded bg-stone-100 p-2 text-stone-500 group-hover:bg-brand-700/10 group-hover:text-brand-700">
              <Upload className="h-4 w-4" />
            </div>
            <div className="text-center">
              <p className="text-xs font-medium text-stone-700">
                {placeholder || "Click to upload"}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                {accept
                  ? `Supported: ${accept
                      .split(",")
                      .map((ext) => ext.trim().replace(".", "").toUpperCase())
                      .join(", ")}`
                  : "Select a file"}
              </p>
            </div>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="rounded bg-brand-700 p-2 text-white shrink-0">
                {getFileIcon(value)}
              </div>
              <div className="overflow-hidden">
                <p className="truncate text-xs font-medium text-stone-700">
                  {value.name}
                </p>
                <p className="text-[11px] text-stone-500">
                  {(value.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="rounded p-1 text-stone-400 hover:bg-stone-200 hover:text-stone-600 transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
