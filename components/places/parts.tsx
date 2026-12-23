"use client";

import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { downloadReport, sendReminders, type PlaceKey, type ReportParams, type ReportPath } from "@/services/reports";
import { cn } from "@/lib/utils";

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const TYPE_NAMES: Record<string, string> = { pdf: "PDF", video: "video", audio: "audio" };
/** "PDF, video". */
export const typeNames = (types: string[]) =>
  types.length ? types.map((t) => TYPE_NAMES[t] ?? t).join(", ").replace(/^./, (c) => c.toUpperCase()) : "No file";

/** Page title, the facts under it, and the page's buttons. */
export function PlaceHeader({
  crumb,
  title,
  facts,
  actions,
}: {
  crumb?: ReactNode;
  title: ReactNode;
  facts?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {crumb && <div className="text-[13px] text-stone-600">{crumb}</div>}
        <h1 className="break-words text-2xl font-semibold leading-tight text-stone-900">{title}</h1>
        {facts && <p className="mt-0.5 text-sm text-stone-600">{facts}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 print:hidden">{actions}</div>}
    </div>
  );
}

export function Section({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-1">
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold text-stone-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export type Column = { label: string; align?: "left" | "center" | "right"; hideLabel?: boolean; className?: string; cellClassName?: string };
const ALIGN = { left: "text-left", center: "text-center", right: "text-right" };

/** The plain table used on these pages: ruled rows, no box around it. */
export function PlainTable({
  label,
  columns,
  rows,
  empty,
}: {
  label: string;
  columns: Column[];
  rows: { key: string; cells: ReactNode[] }[];
  empty: string;
}) {
  if (rows.length === 0) return <p className="border-t border-stone-300 py-3 text-sm text-stone-600">{empty}</p>;
  return (
    // relative: keeps the screen-reader-only text inside the scrolling box.
    <div className="relative overflow-x-auto">
      <table aria-label={label} className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-stone-300">
            {columns.map((c, i) => (
              <th
                key={i}
                scope="col"
                className={cn("px-3 py-2 text-[13px] font-medium text-stone-600", ALIGN[c.align ?? "left"], c.className)}
              >
                {c.hideLabel ? <span className="sr-only">{c.label}</span> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-stone-200 last:border-0">
              {row.cells.map((cell, i) => {
                const Cell = i === 0 ? "th" : "td";
                return (
                  <Cell
                    key={i}
                    scope={i === 0 ? "row" : undefined}
                    className={cn(
                      "px-3 py-2 text-stone-900 tabular-nums",
                      i === 0 ? "min-w-36 font-medium" : "font-normal",
                      ALIGN[columns[i].align ?? "left"],
                      columns[i].cellClassName,
                    )}
                  >
                    {cell}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "22 of 32" with a bar. Orange below 70%. */
export function ReadBar({ done, total }: { done: number; total: number }) {
  if (!total) return <span className="text-stone-600">Nothing to read</span>;
  const part = done / total;
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-stone-200">
        <span
          className={cn("block h-full rounded-full", part >= 0.7 ? "bg-brand-700" : "bg-orange-700")}
          style={{ width: `${100 * part}%` }}
        />
      </span>
      <span className="whitespace-nowrap">
        {done} of {total}
      </span>
    </span>
  );
}

/**
 * Emails people the SOPs they have left. Asks first when it goes to more than
 * one person.
 */
export function RemindButton({
  place,
  sop,
  person,
  count,
  label,
  main,
}: {
  place: PlaceKey;
  sop?: string;
  person?: string;
  count: number;
  label: string;
  main?: boolean;
}) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState(false);
  const [sending, setSending] = useState(false);
  if (count === 0) return null;

  const send = async () => {
    setSending(true);
    try {
      const { reminded, skipped } = await sendReminders(headers, { place, sop, person });
      toast.success(
        (reminded.length === 1 ? `Reminder sent to ${reminded[0].name}.` : `Reminders sent to ${plural(reminded.length, "person", "people")}.`) +
          (skipped.length ? ` ${plural(skipped.length, "person was", "people were")} already reminded in the last day.` : ""),
      );
      setAsking(false);
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    } catch (e) {
      const detail = (e as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      toast.error(detail || "The reminder couldn't be sent. Try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Button
        variant={main ? "default" : "outline"}
        className="h-9 rounded-md px-3.5"
        disabled={sending}
        onClick={() => (count > 1 ? setAsking(true) : send())}
      >
        {sending && !asking && <Loader2 className="animate-spin" />}
        {label}
      </Button>
      <AlertDialog open={asking} onOpenChange={(open) => !sending && setAsking(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Email {plural(count, "person", "people")}?</AlertDialogTitle>
            <AlertDialogDescription>
              {sop ? "Each person gets an email asking them to read this SOP." : "Each person gets an email listing the SOPs they still have to read."}
              {" "}You can remind them again after a day.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sending}>Cancel</AlertDialogCancel>
            <Button onClick={send} disabled={sending}>
              {sending && <Loader2 className="animate-spin" />}
              Send emails
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function DownloadButton({
  path,
  params,
  filename,
  main,
}: {
  path: ReportPath;
  params?: ReportParams;
  filename: string;
  main?: boolean;
}) {
  const headers = useAxiosAuth();
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      await downloadReport(path, filename, headers, params);
    } catch {
      toast.error("The file couldn't be downloaded. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button variant={main ? "default" : "outline"} className="h-9 rounded-md px-3.5" onClick={download} disabled={busy}>
      {busy ? <Loader2 className="animate-spin" /> : <Download />}
      Download Excel
    </Button>
  );
}
