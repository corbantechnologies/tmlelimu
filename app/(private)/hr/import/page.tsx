"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import FormPage from "@/components/private/FormPage";
import { PlainTable, plural, Section } from "@/components/places/parts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropZone } from "@/components/ui/drop-zone";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { errorMessage } from "@/lib/errors";
import { downloadImportTemplate, previewImport, saveImport, type ImportResult, type ImportRow } from "@/services/bulk";
import { cn } from "@/lib/utils";

const STATUS: Record<ImportRow["status"], { label: string; className: string }> = {
  problem: { label: "Problem", className: "text-red-700" },
  new: { label: "New person", className: "text-green-800" },
  update: { label: "Changes", className: "text-brand-700" },
  places: { label: "New place", className: "text-green-800" },
  same: { label: "No change", className: "text-stone-600" },
};
const SHOWN = 100;

/** "12 new people, 2 people changed and 3 new places". */
function outcome({ new_people, updated_people, new_places }: ImportResult) {
  const parts = [
    new_people && plural(new_people, "new person", "new people"),
    updated_people && `${plural(updated_people, "person", "people")} changed`,
    new_places.length && plural(new_places.length, "new place"),
  ].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] || "nothing to change";
}

function Rows({ rows }: { rows: ImportRow[] }) {
  const [filter, setFilter] = useState<ImportRow["status"] | "all" | "notes">("all");
  const [shown, setShown] = useState(SHOWN);
  const kinds = (Object.keys(STATUS) as ImportRow["status"][])
    .map((status) => ({ status, count: rows.filter((r) => r.status === status).length }))
    .filter((k) => k.count > 0);
  const noted = rows.filter((r) => r.notes.length > 0);
  const matching = filter === "all" ? rows : filter === "notes" ? noted : rows.filter((r) => r.status === filter);
  const filters = [
    { status: "all" as const, count: rows.length },
    ...kinds,
    ...(noted.length ? [{ status: "notes" as const, count: noted.length }] : []),
  ];
  return (
    <Section title="Every row">
      <div className="flex flex-wrap gap-2 pb-1" role="group" aria-label="Show">
        {filters.map(({ status, count }) => (
          <button
            key={status}
            type="button"
            aria-pressed={filter === status}
            onClick={() => {
              setFilter(status);
              setShown(SHOWN);
            }}
            className={cn(
              "rounded-full border px-3 py-1 text-[13px]",
              filter === status
                ? "border-brand-700 bg-brand-50 font-medium text-brand-700"
                : "border-stone-300 text-stone-700 hover:bg-stone-50",
            )}
          >
            {status === "all" ? "All" : status === "notes" ? "Worth checking" : STATUS[status].label} ({count})
          </button>
        ))}
      </div>
      <PlainTable
        label="Rows in the file"
        empty="No rows."
        columns={[
          { label: "Row" },
          { label: "Person" },
          { label: "Department" },
          { label: "Role" },
          { label: "What happens" },
        ]}
        rows={matching.slice(0, shown).map((r) => ({
          key: String(r.row),
          cells: [
            <span key="row" className="whitespace-nowrap">
              {r.row} <span className={cn("ml-1.5 text-[13px]", STATUS[r.status].className)}>{STATUS[r.status].label}</span>
            </span>,
            r.name || r.email ? (
              <span key="person">
                {r.name}
                <span className="block text-[13px] text-stone-600">{r.email}</span>
              </span>
            ) : (
              ""
            ),
            [r.department, r.unit, r.area].filter(Boolean).join(", "),
            r.role,
            <ul key="what" className="space-y-0.5">
              {r.problems.map((text) => (
                <li key={text} className="text-red-700">{text}</li>
              ))}
              {r.changes.map((text) => (
                <li key={text}>{text}</li>
              ))}
              {r.notes.map((text) => (
                <li key={text} className="text-orange-800">{text}</li>
              ))}
              {r.problems.length + r.changes.length + r.notes.length === 0 && (
                <li className="text-stone-600">{r.status === "new" ? "Gets an account" : "Already in Elimu"}</li>
              )}
            </ul>,
          ],
        }))}
      />
      {matching.length > shown && (
        <Button type="button" variant="outline" size="sm" onClick={() => setShown(shown + SHOWN)}>
          Show more ({matching.length - shown} left)
        </Button>
      )}
    </Section>
  );
}

export default function ImportPage() {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"template" | "check" | "save" | null>(null);
  const [sendEmails, setSendEmails] = useState(true);

  const template = async () => {
    setBusy("template");
    try {
      await downloadImportTemplate(headers);
    } catch {
      toast.error("The template couldn't be downloaded. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const check = async (chosen: File) => {
    setFile(chosen);
    setResult(null);
    setError("");
    setBusy("check");
    try {
      setResult(await previewImport(chosen, headers));
    } catch (e) {
      setError(errorMessage(e, "The file couldn't be checked. Try again."));
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!file) return;
    setBusy("save");
    setError("");
    try {
      setResult(await saveImport(file, sendEmails, headers));
      queryClient.invalidateQueries();
      window.scrollTo({ top: 0 });
    } catch (e) {
      // The browser refuses to send a file that was edited after it was chosen.
      setError(errorMessage(e, "Nothing was saved. If you changed the file, choose it again."));
    } finally {
      setBusy(null);
    }
  };

  const changes = result ? result.new_people + result.updated_people + result.new_places.length : 0;
  const goodRows = result ? result.rows.length - result.problems - result.unchanged : 0;

  return (
    <FormPage
      title="Upload people and places from Excel"
      description="One row per person, with their area, unit, department and role. Places that don't exist yet are created."
      backHref="/hr/employees"
      backLabel="Employees"
      wide
    >
      <div className="space-y-5">
        {!result?.saved && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={template} disabled={!!busy}>
                {busy === "template" ? <Loader2 className="animate-spin" /> : <Download />}
                Download the template
              </Button>
              <p className="text-sm text-stone-600">It explains each column and lists your roles and places.</p>
            </div>
            <DropZone
              label={file ? `${file.name}. Choose another file` : "Choose your spreadsheet"}
              hint="Excel (.xlsx) or CSV, up to 2,000 rows. Nothing is saved until you have checked it."
              accept=".xlsx,.csv"
              disabled={!!busy}
              onFiles={([chosen]) => check(chosen)}
            />
          </div>
        )}

        {busy === "check" && (
          <p className="flex items-center gap-2 text-sm text-stone-600">
            <Loader2 className="h-4 w-4 animate-spin" /> Checking the file...
          </p>
        )}
        {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

        {result && (
          <>
            <div role="status" className="space-y-1">
              <h2 className="text-lg font-semibold text-stone-900">
                {result.saved ? "Saved" : "This will save"}: {outcome(result)}
              </h2>
              {result.problems > 0 && (
                <p className="text-sm text-red-700">
                  {plural(result.problems, "row has a problem", "rows have problems")} and{" "}
                  {result.problems === 1 ? "is" : "are"} left out. Fix {result.problems === 1 ? "it" : "them"} in the
                  spreadsheet and upload it again. Rows already saved won&apos;t be added twice.
                </p>
              )}
            </div>

            {result.new_places.length > 0 && (
              <Section title={result.saved ? "Places created" : "Places it will create"}>
                <ul className="max-h-52 divide-y divide-stone-200 overflow-y-auto rounded-md border border-stone-200">
                  {result.new_places.map((p) => (
                    <li key={p.level + p.path} className="flex justify-between gap-3 px-3 py-1.5 text-sm">
                      <span>{p.path}</span>
                      <span className="capitalize text-stone-600">{p.level}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            <Rows key={String(result.saved)} rows={result.rows} />

            {result.saved ? (
              <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-4">
                <Button asChild>
                  <Link href="/hr/employees">See employees</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/hr/organisation">See the organisation</Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setResult(null);
                    setFile(null);
                  }}
                >
                  Upload another file
                </Button>
              </div>
            ) : (
              <div className="space-y-3 border-t border-stone-200 pt-4">
                {result.new_people > 0 && (
                  <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                    <Checkbox
                      className="mt-0.5"
                      checked={sendEmails}
                      onCheckedChange={(on) => setSendEmails(on === true)}
                    />
                    <span>
                      Email {plural(result.new_people, "new person", "new people")} a link to choose a password
                      <span className="block text-[13px] text-stone-600">
                        The link works for 3 days. Untick this to send it later from the Employees page.
                      </span>
                    </span>
                  </label>
                )}
                <Button type="button" onClick={save} disabled={!!busy || changes === 0}>
                  {busy === "save" && <Loader2 className="animate-spin" />}
                  {changes === 0 ? "Nothing to save" : `Save ${plural(goodRows, "row")}`}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </FormPage>
  );
}
