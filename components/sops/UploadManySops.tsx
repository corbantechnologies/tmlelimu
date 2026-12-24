"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { plural } from "@/components/places/parts";
import AudiencePicker, { appendAudience, audienceError, type AudienceValue } from "@/components/sops/AudiencePicker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropZone } from "@/components/ui/drop-zone";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { errorMessage } from "@/lib/errors";
import { readFileName, SOP_FILE_TYPES, sopFileType } from "@/lib/sop-files";
import { createSOPAsset, type AssetType } from "@/services/sopassets";
import { createSops } from "@/services/sops";

const LABELS: Record<AssetType, string> = { pdf: "PDF Document", video: "Video Walkthrough", audio: "Audio Version" };

interface SopFile {
  type: AssetType;
  file: File;
  uploaded?: boolean;
}

interface Row {
  id: number;
  title: string;
  code: string;
  files: SopFile[];
  /** Set once the SOP exists, so that trying again only sends its missing files. */
  reference?: string;
  done?: boolean;
  error?: string;
}

const megabytes = (bytes: number) => `${Math.max(0.1, bytes / 1024 / 1024).toFixed(1)} MB`;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What must be fixed before a row can be sent. */
function rowProblem(row: Row, rows: Row[]): string | null {
  if (row.reference) return null;
  if (!row.title.trim()) return "Add a title.";
  if (row.title.trim().length > 255) return "The title is too long.";
  const others = rows.filter((r) => r.id !== row.id);
  if (others.some((r) => same(r.title, row.title))) return "Another SOP in this list has the same title.";
  if (row.code.trim() && others.some((r) => same(r.code, row.code))) return "Another SOP in this list has the same code.";
  return null;
}

export default function UploadManySops({ listHref, defaultAudience }: { listHref: string; defaultAudience: AudienceValue }) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const nextId = useRef(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [audience, setAudience] = useState<AudienceValue>(defaultAudience);
  const [audienceProblem, setAudienceProblem] = useState<string | null>(null);
  const [active, setActive] = useState(true);
  const [sending, setSending] = useState<{ id: number; percent: number } | null>(null);

  const waiting = rows.filter((r) => !r.done);
  const done = rows.length - waiting.length;

  useEffect(() => {
    if (!sending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sending]);

  const patch = (id: number, change: Partial<Row>) =>
    setRows((now) => now.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const addFiles = (files: File[]) => {
    const next = [...rows];
    const refused: string[] = [];
    for (const file of files) {
      const type = sopFileType(file.name);
      if (!type) {
        refused.push(file.name);
        continue;
      }
      const { title, code } = readFileName(file.name);
      // "Cash handling.pdf" and "Cash handling.mp4" are one SOP in two formats.
      const match = next.findIndex(
        (r) => !r.done && !r.reference && same(r.title, title) && same(r.code, code) && !r.files.some((f) => f.type === type),
      );
      if (match >= 0) next[match] = { ...next[match], files: [...next[match].files, { type, file }] };
      else next.push({ id: nextId.current++, title, code, files: [{ type, file }] });
    }
    setRows(next);
    setIgnored(refused);
  };

  const sendRow = async (row: Row) => {
    let reference = row.reference;
    if (!reference) {
      const form = new FormData();
      form.append("title", row.title.trim());
      form.append("code", row.code.trim());
      form.append("is_active", String(active));
      appendAudience(form, audience);
      reference = (await createSops(form, headers)).reference;
      patch(row.id, { reference });
    }
    const files = row.files.map((f) => ({ ...f }));
    for (const item of files.filter((f) => !f.uploaded)) {
      const form = new FormData();
      form.append("sop", reference);
      form.append("asset_type", item.type);
      form.append("title", LABELS[item.type]);
      form.append("file", item.file);
      await createSOPAsset(form, headers, (percent) => setSending({ id: row.id, percent }));
      item.uploaded = true;
      patch(row.id, { files: files.map((f) => ({ ...f })) });
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = audienceError(audience);
    setAudienceProblem(problem);
    if (problem) return;
    const checked = rows.map((r) => (r.done ? r : { ...r, error: rowProblem(r, rows) ?? undefined }));
    setRows(checked);
    if (checked.some((r) => r.error)) return;
    // One at a time: a slow connection finishes some instead of failing all.
    for (const row of checked.filter((r) => !r.done)) {
      setSending({ id: row.id, percent: 0 });
      try {
        await sendRow(row);
        patch(row.id, { done: true });
      } catch (error) {
        patch(row.id, { error: errorMessage(error, "This one couldn't be uploaded. Try again.") });
      }
    }
    setSending(null);
    queryClient.invalidateQueries();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <DropZone
        label={rows.length ? "Add more files" : "Choose the SOP files"}
        hint="PDF, video or audio. Titles and codes are read from the file names, and you can change them below."
        accept={SOP_FILE_TYPES}
        multiple
        disabled={!!sending}
        onFiles={addFiles}
      />
      {ignored.length > 0 && (
        <p role="alert" className="text-sm text-red-700">
          Left out because they aren&apos;t a PDF, video or audio file: {ignored.join(", ")}.
        </p>
      )}

      {rows.length > 0 && (
        <>
          <ul aria-label="SOPs to upload" className="divide-y divide-stone-200 border-y border-stone-200">
            {rows.map((row) => {
              const now = sending?.id === row.id;
              const fixed = !!sending || row.done || !!row.reference;
              return (
                <li key={row.id} className="py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      aria-label="Title"
                      placeholder="Title"
                      className="min-w-0 basis-full sm:flex-1 sm:basis-0"
                      value={row.title}
                      disabled={fixed}
                      onChange={(e) => patch(row.id, { title: e.target.value, error: undefined })}
                    />
                    <Input
                      aria-label={`Code for ${row.title}`}
                      placeholder="Code (optional)"
                      className="w-0 flex-1 sm:w-44 sm:flex-none"
                      maxLength={50}
                      value={row.code}
                      disabled={fixed}
                      onChange={(e) => patch(row.id, { code: e.target.value, error: undefined })}
                    />
                    <span className="flex w-9 shrink-0 justify-center">
                      {row.done ? (
                        <CheckCircle2 className="h-5 w-5 text-green-700" aria-label="Uploaded" />
                      ) : now ? (
                        <Loader2 className="h-5 w-5 animate-spin text-brand-700" aria-label="Uploading" />
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Leave out ${row.title}`}
                          disabled={!!sending}
                          onClick={() => setRows(rows.filter((r) => r.id !== row.id))}
                        >
                          <X />
                        </Button>
                      )}
                    </span>
                  </div>
                  <p className="mt-1 break-all text-[13px] text-stone-600">
                    {row.files.map((f) => `${f.file.name} (${megabytes(f.file.size)})`).join(", ")}
                    {now && `. Uploading, ${sending.percent}%`}
                  </p>
                  {row.error && (
                    <p role="alert" className="mt-0.5 text-[13px] text-red-700">
                      {row.error}
                      {row.reference && " The SOP was created, but not all its files arrived."}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          {waiting.length > 0 && (
            <fieldset disabled={!!sending} className="space-y-4">
              <AudiencePicker
                value={audience}
                onChange={(value) => {
                  setAudience(value);
                  setAudienceProblem(null);
                }}
                error={audienceProblem}
              />
              <p className="text-[13px] text-stone-600">
                Every SOP in this list goes to the same people. For a different department, upload those separately.
              </p>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <Checkbox className="mt-0.5" checked={active} onCheckedChange={(on) => setActive(on === true)} />
                <span>
                  Show them to staff straight away
                  <span className="block text-[13px] text-stone-600">Untick to keep them hidden until you activate them.</span>
                </span>
              </label>
            </fieldset>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {waiting.length > 0 ? (
              <Button type="submit" disabled={!!sending}>
                {sending && <Loader2 className="animate-spin" />}
                {sending ? `Uploading ${done + 1} of ${rows.length}` : `Upload ${plural(waiting.length, "SOP")}`}
              </Button>
            ) : (
              <>
                <Button asChild>
                  <Link href={listHref}>See the SOPs</Link>
                </Button>
                <Button type="button" variant="outline" onClick={() => setRows([])}>Upload more</Button>
              </>
            )}
            <p role="status" className="text-sm text-stone-600">
              {sending
                ? "Keep this page open until it finishes."
                : done > 0 && `${done} of ${rows.length} uploaded.${waiting.length ? " Fix the rest and try again." : ""}`}
            </p>
          </div>
        </>
      )}
    </form>
  );
}
