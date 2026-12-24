"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronRight, Loader2, Plus, Trash2 } from "lucide-react";
import { plural } from "@/components/places/parts";
import UploadBar from "@/components/sops/UploadBar";
import { Button } from "@/components/ui/button";
import SopFields from "@/forms/sops/SopFields";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchDepartments } from "@/hooks/departments/actions";
import { useFetchUnits } from "@/hooks/organisation/actions";
import { errorMessage } from "@/lib/errors";
import {
  checkSop,
  emptySop,
  errorsAfter,
  sendSop,
  sopErrorsFrom,
  sopFiles,
  type SopDraft,
  type SopErrors,
  type SopProgress,
} from "@/lib/sop-draft";
import { cn } from "@/lib/utils";

interface Item {
  id: number;
  draft: SopDraft;
  errors: SopErrors;
  /** Passed its checks and collapsed. */
  added: boolean;
  done?: boolean;
  /** Why the upload failed, when it isn't about one field. */
  failure?: string;
  progress: SopProgress;
}

const same = (a: string, b: string) => a.trim() !== "" && a.trim().toLowerCase() === b.trim().toLowerCase();
const isBlank = ({ draft }: Item) =>
  !draft.title.trim() && !draft.code.trim() && !draft.description.trim() && sopFiles(draft).length === 0;

/** The form's own checks, plus titles and codes repeated in this list. */
function check(item: Item, items: Item[]): SopErrors {
  if (item.progress.reference) return {};
  const errors = checkSop(item.draft);
  const others = items.filter((i) => i.id !== item.id && !isBlank(i));
  if (others.some((i) => same(i.draft.title, item.draft.title))) errors.title = "Another SOP in this list has this title.";
  if (others.some((i) => same(i.draft.code, item.draft.code))) errors.code = "Another SOP in this list has this code.";
  return errors;
}

/** Fill in one SOP after another with the usual form, then upload them all. */
export default function UploadManySops({ listHref }: { listHref: string }) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: units } = useFetchUnits();
  const { data: departments } = useFetchDepartments();
  const nextId = useRef(2);
  const [items, setItems] = useState<Item[]>([
    { id: 1, draft: emptySop(), errors: {}, added: false, progress: { sent: [] } },
  ]);
  const [openId, setOpenId] = useState<number | null>(1);
  const [sending, setSending] = useState<{ id: number; text: string; percent: number } | null>(null);

  useEffect(() => {
    if (!sending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sending]);

  const patch = (id: number, change: Partial<Item>) =>
    setItems((now) => now.map((i) => (i.id === id ? { ...i, ...change } : i)));

  const waiting = items.filter((i) => !i.done);
  const filled = waiting.filter((i) => !isBlank(i));
  const done = items.length - waiting.length;

  const audienceText = ({ audience, unit_refs, department_refs }: SopDraft) => {
    if (audience === "group") return "Whole group";
    const chosen =
      audience === "units"
        ? (units ?? []).filter((u) => unit_refs.includes(u.reference)).map((u) => u.name)
        : (departments ?? [])
            .filter((d) => department_refs.includes(d.reference))
            .map((d) => (d.unit_detail ? `${d.name}, ${d.unit_detail.name}` : d.name));
    if (chosen.length === 0) return "Nobody chosen yet";
    return chosen.length > 2 ? `${chosen.slice(0, 2).join("; ")} and ${chosen.length - 2} more` : chosen.join("; ");
  };

  /** Collapses the SOP when it is complete. Otherwise shows what is missing. */
  const add = (item: Item) => {
    const errors = check(item, items);
    const good = Object.keys(errors).length === 0;
    patch(item.id, { errors, added: good, failure: undefined });
    if (good) setOpenId(null);
  };

  const addAnother = () => {
    const id = nextId.current++;
    // Most lists are for the same people, so start from the last choice.
    const last = items.at(-1)?.draft;
    const draft = emptySop(
      last && { audience: last.audience, unit_refs: last.unit_refs, department_refs: last.department_refs },
    );
    setItems([...items, { id, draft, errors: {}, added: false, progress: { sent: [] } }]);
    setOpenId(id);
  };

  const uploadAll = async () => {
    const checked = items
      .filter((i) => i.done || !isBlank(i))
      .map((i, _, all) => {
        if (i.done) return i;
        const errors = check(i, all);
        return { ...i, errors, added: Object.keys(errors).length === 0, failure: undefined };
      });
    setItems(checked);
    const bad = checked.find((i) => !i.done && !i.added);
    setOpenId(bad?.id ?? null);
    if (bad) return;
    // One at a time: a slow connection finishes some instead of failing all.
    for (const item of checked.filter((i) => !i.done)) {
      const progress = { ...item.progress, sent: [...item.progress.sent] };
      setSending({ id: item.id, text: "Creating the SOP", percent: 0 });
      try {
        await sendSop(item.draft, headers, progress, (text, percent) => setSending({ id: item.id, text, percent }));
        patch(item.id, { done: true, progress });
      } catch (error) {
        const errors = progress.reference ? {} : sopErrorsFrom(error);
        const message = errorMessage(error, "This SOP couldn't be uploaded. Try again.");
        patch(item.id, {
          progress,
          errors,
          failure: progress.reference ? `The SOP was created, but not all its files arrived. ${message}` : message,
        });
      }
    }
    setSending(null);
    queryClient.invalidateQueries();
  };

  return (
    <div className="space-y-4">
      <ul aria-label="SOPs to upload" className="space-y-3">
        {items.map((item, index) => {
          const { draft } = item;
          const open = openId === item.id;
          const now = sending?.id === item.id;
          const locked = !!item.done || !!item.progress.reference;
          const files = sopFiles(draft);
          return (
            <li key={item.id} className={cn("rounded-lg border bg-white", open ? "border-brand-700" : "border-stone-200")}>
              <div className="flex items-center gap-2 pr-2">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`sop-${item.id}-form`}
                  disabled={locked || !!sending}
                  onClick={() => setOpenId(open ? null : item.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left enabled:hover:bg-stone-50"
                >
                  <ChevronRight
                    aria-hidden
                    className={cn("h-4 w-4 shrink-0 text-stone-500", open && "rotate-90", locked && "invisible")}
                  />
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-semibold text-stone-900">
                      {index + 1}. {draft.title.trim() || "New SOP"}
                      {draft.code.trim() && <span className="ml-2 font-normal text-stone-600">{draft.code.trim()}</span>}
                    </span>
                    {!open && (
                      <span className="block break-words text-[13px] text-stone-600">
                        {files.length ? files.map((f) => f.file.name).join(", ") : "No files yet"}. For{" "}
                        {audienceText(draft)}.
                      </span>
                    )}
                  </span>
                </button>
                {item.done ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-green-800">
                    <CheckCircle2 className="h-4 w-4" aria-hidden /> Uploaded
                  </span>
                ) : now ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-700" aria-hidden />
                ) : (
                  <>
                    {!open && !item.added && <span className="shrink-0 text-[13px] text-orange-800">Not finished</span>}
                    {items.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${draft.title.trim() || "this SOP"}`}
                        disabled={!!sending}
                        onClick={() => {
                          setItems(items.filter((i) => i.id !== item.id));
                          if (open) setOpenId(null);
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </>
                )}
              </div>
              {item.failure && !now && (
                <p role="alert" className="px-3 pb-2.5 text-[13px] text-red-700">{item.failure}</p>
              )}
              {now && (
                <div className="px-3 pb-3">
                  <UploadBar text={sending.text} percent={sending.percent} />
                </div>
              )}
              {open && (
                <form
                  id={`sop-${item.id}-form`}
                  noValidate
                  className="space-y-5 border-t border-stone-200 p-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    add(item);
                  }}
                >
                  <SopFields
                    idPrefix={`sop-${item.id}`}
                    value={draft}
                    errors={item.errors}
                    onChange={(change) =>
                      patch(item.id, { draft: { ...draft, ...change }, errors: errorsAfter(item.errors, change), added: false })
                    }
                  />
                  <Button type="submit">Add to the list</Button>
                </form>
              )}
            </li>
          );
        })}
      </ul>

      {openId === null && !sending && (
        <Button type="button" variant="outline" onClick={addAnother}>
          <Plus aria-hidden /> Add another SOP
        </Button>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-stone-200 pt-4">
        {waiting.length === 0 ? (
          <Button asChild>
            <Link href={listHref}>See the SOPs</Link>
          </Button>
        ) : (
          <Button type="button" onClick={uploadAll} disabled={!!sending || filled.length === 0}>
            {sending && <Loader2 className="animate-spin" />}
            {sending ? "Uploading..." : filled.length ? `Upload ${plural(filled.length, "SOP")}` : "Upload"}
          </Button>
        )}
        <p role="status" className="text-sm text-stone-600">
          {sending
            ? "Keep this page open until it finishes."
            : done > 0
              ? `${done} of ${items.length} uploaded.${filled.length ? " Upload again to send the rest." : ""}`
              : "Nothing is uploaded until you press Upload."}
        </p>
      </div>
    </div>
  );
}
