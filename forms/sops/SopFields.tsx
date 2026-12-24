"use client";

import { FileText, Headphones, Video } from "lucide-react";
import AudiencePicker from "@/components/sops/AudiencePicker";
import { FilePicker } from "@/components/ui/file-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { SopDraft, SopErrors } from "@/lib/sop-draft";

/** Every field of a new SOP. Used for one SOP and for each of many. */
export default function SopFields({
  idPrefix = "sop",
  value,
  errors,
  onChange,
}: {
  idPrefix?: string;
  value: SopDraft;
  errors: SopErrors;
  onChange: (change: Partial<SopDraft>) => void;
}) {
  const id = (field: string) => `${idPrefix}-${field}`;
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor={id("title")} className="text-stone-700">
          Title
        </Label>
        <Input
          id={id("title")}
          name="title"
          type="text"
          placeholder="e.g. Employee Code of Conduct"
          onChange={(e) => onChange({ title: e.target.value })}
          value={value.title}
          className={
            errors.title
              ? "border-red-500 focus-visible:ring-red-500"
              : "border-stone-200 focus-visible:ring-brand-700"
          }
        />
        {errors.title && (
          <p className="text-sm text-red-500">{errors.title}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={id("code")} className="text-stone-700">
          SOP code
        </Label>
        <Input
          id={id("code")}
          name="code"
          type="text"
          maxLength={50}
          placeholder="e.g. TML-GKC-001"
          onChange={(e) => onChange({ code: e.target.value })}
          value={value.code}
          className={
            errors.code
              ? "border-red-500 focus-visible:ring-red-500"
              : "border-stone-200 focus-visible:ring-brand-700"
          }
        />
        {errors.code ? (
          <p className="text-sm text-red-500">{errors.code}</p>
        ) : (
          <p className="text-xs text-stone-500">Leave blank to have one generated.</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor={id("description")} className="text-stone-700">
          Description
        </Label>
        <Textarea
          id={id("description")}
          name="description"
          placeholder="Brief overview of the SOP..."
          onChange={(e) => onChange({ description: e.target.value })}
          value={value.description}
          rows={3}
          className={`resize-none min-h-[75px] ${
            errors.description
              ? "border-red-500 focus-visible:ring-red-500"
              : "border-stone-200 focus-visible:ring-brand-700"
          }`}
        />
        {errors.description && (
          <p className="text-sm text-red-500">{errors.description}</p>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-stone-700">
            SOP Formats (attach one or more)
          </Label>
          <span className="text-[11px] text-stone-400 font-medium">
            PDF, Video, and/or Audio
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div className="space-y-1.5">
            <Label
              htmlFor={id("pdfFile")}
              className="text-xs text-stone-600 flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-brand-700" /> PDF Document
            </Label>
            <FilePicker
              id={id("pdfFile")}
              name="pdfFile"
              accept=".pdf"
              placeholder="Upload PDF document"
              value={value.pdfFile}
              onChange={(file) => onChange({ pdfFile: file })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label
                htmlFor={id("videoFile")}
                className="text-xs text-stone-600 flex items-center gap-1.5"
              >
                <Video className="w-3.5 h-3.5 text-brand-700" /> Video Walkthrough
              </Label>
              <FilePicker
                id={id("videoFile")}
                name="videoFile"
                accept=".mp4,.webm,.mov"
                placeholder="Upload video"
                value={value.videoFile}
                onChange={(file) => onChange({ videoFile: file })}
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor={id("audioFile")}
                className="text-xs text-stone-600 flex items-center gap-1.5"
              >
                <Headphones className="w-3.5 h-3.5 text-brand-700" /> Audio Version
              </Label>
              <FilePicker
                id={id("audioFile")}
                name="audioFile"
                accept=".mp3,.wav,.m4a,.ogg,.aac"
                placeholder="Upload audio"
                value={value.audioFile}
                onChange={(file) => onChange({ audioFile: file })}
              />
            </div>
          </div>
        </div>

        {errors.files && <p className="text-sm text-red-500">{errors.files}</p>}
      </div>

      <AudiencePicker
        value={{
          audience: value.audience,
          unit_refs: value.unit_refs,
          department_refs: value.department_refs,
        }}
        onChange={onChange}
        error={errors.audience}
      />

      <div className="flex flex-row items-center justify-between rounded border border-stone-200 bg-stone-50 p-3 shadow-sm">
          <div className="space-y-0.5">
            <Label
              htmlFor={id("is_active")}
              className="text-sm text-stone-700 font-semibold"
            >
              Active Status
            </Label>
            <p className="text-[11px] text-stone-500 leading-tight pr-2">
              Visible to employees immediately.
            </p>
          </div>
          <Switch
            id={id("is_active")}
            checked={value.is_active}
            onCheckedChange={(checked) => onChange({ is_active: checked })}
            className="data-[state=checked]:bg-brand-700"
          />
        </div>
    </div>
  );
}
