import { appendAudience, audienceError, type AudienceValue } from "@/components/sops/AudiencePicker";
import { createSOPAsset, type AssetType } from "@/services/sopassets";
import { createSops } from "@/services/sops";

/** A new SOP as it is being filled in. */
export interface SopDraft extends AudienceValue {
  title: string;
  code: string;
  description: string;
  pdfFile: File | null;
  videoFile: File | null;
  audioFile: File | null;
  is_active: boolean;
}

export type SopErrors = Partial<Record<"title" | "code" | "description" | "files" | "audience", string>>;

export const emptySop = (audience?: Partial<AudienceValue>): SopDraft => ({
  title: "",
  code: "",
  description: "",
  pdfFile: null,
  videoFile: null,
  audioFile: null,
  is_active: true,
  audience: "departments",
  unit_refs: [],
  department_refs: [],
  ...audience,
});

const FILES: { type: AssetType; field: "pdfFile" | "videoFile" | "audioFile"; label: string }[] = [
  { type: "pdf", field: "pdfFile", label: "PDF Document" },
  { type: "video", field: "videoFile", label: "Video Walkthrough" },
  { type: "audio", field: "audioFile", label: "Audio Version" },
];

export const sopFiles = (draft: SopDraft) =>
  FILES.flatMap(({ type, field, label }) => (draft[field] ? [{ type, label, file: draft[field] }] : []));

export function checkSop(draft: SopDraft): SopErrors {
  const errors: SopErrors = {};
  if (!draft.title.trim()) errors.title = "Title is required";
  else if (draft.title.trim().length > 255) errors.title = "The title is too long";
  if (!draft.description.trim()) errors.description = "Description is required";
  if (sopFiles(draft).length === 0) errors.files = "Attach at least one SOP file (PDF, Video, or Audio).";
  const audience = audienceError(draft);
  if (audience) errors.audience = audience;
  return errors;
}

/** The errors left after an edit: a field stops complaining once it's changed. */
export function errorsAfter(errors: SopErrors, change: Partial<SopDraft>): SopErrors {
  const left = { ...errors };
  for (const key of Object.keys(change)) {
    if (key.endsWith("File")) delete left.files;
    else if (key === "audience" || key.endsWith("_refs")) delete left.audience;
    else delete left[key as keyof SopErrors];
  }
  return left;
}

/** How far an SOP got, so that trying again doesn't create it twice. */
export interface SopProgress {
  reference?: string;
  sent: AssetType[];
}

/**
 * Creates the SOP, then uploads its files one by one. Updates `progress` as it
 * goes: pass the same object again after a failure to carry on from there.
 */
export async function sendSop(
  draft: SopDraft,
  headers: { headers: { Authorization: string } },
  progress: SopProgress,
  onStatus: (status: string, percent: number) => void,
) {
  if (!progress.reference) {
    onStatus("Creating the SOP", 0);
    const form = new FormData();
    form.append("title", draft.title.trim());
    form.append("code", draft.code.trim());
    form.append("description", draft.description.trim());
    form.append("is_active", String(draft.is_active));
    appendAudience(form, draft);
    progress.reference = (await createSops(form, headers)).reference;
  }
  for (const { type, label, file } of sopFiles(draft)) {
    if (progress.sent.includes(type)) continue;
    onStatus(`Uploading ${label}`, 0);
    const form = new FormData();
    form.append("sop", progress.reference);
    form.append("asset_type", type);
    form.append("title", label);
    form.append("file", file);
    await createSOPAsset(form, headers, (percent) => onStatus(`Uploading ${label}`, percent));
    progress.sent.push(type);
  }
}

/** Field errors from the API, for the fields that have a place to show them. */
export function sopErrorsFrom(error: unknown): SopErrors {
  const data = (error as { response?: { data?: Record<string, string[]> } })?.response?.data ?? {};
  const first = (key: string) => (Array.isArray(data[key]) ? data[key][0] : undefined);
  const errors: SopErrors = {
    title: first("title"),
    code: first("code"),
    description: first("description"),
    files: first("file"),
    audience: first("unit_refs") ?? first("department_refs"),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, text]) => text));
}
