"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import PlacesFrame, { flattenPlaces, percent } from "@/components/places/PlacesFrame";
import {
  DownloadButton,
  PlaceHeader,
  PlainTable,
  ReadBar,
  RemindButton,
  longDate,
  plural,
  typeNames,
} from "@/components/places/parts";
import { useJoiners, usePlace, usePlaces, useProblems, useUnread } from "@/hooks/reports/actions";
import { usePortal } from "@/hooks/roles/usePortal";
import { sopHref } from "@/lib/portal";
import type { PlaceNode } from "@/services/reports";
import { cn } from "@/lib/utils";

const REPORTS = [
  { id: "places", label: "By place" },
  { id: "sops", label: "By SOP" },
  { id: "unread", label: "Still to read" },
  { id: "joiners", label: "New staff" },
  { id: "problems", label: "SOPs to fix" },
] as const;
type ReportId = (typeof REPORTS)[number]["id"];

const reportHref = (report: ReportId, place: string, sop?: string | null) =>
  `/reports?${new URLSearchParams({ report, place, ...(sop ? { sop } : {}) })}`;

function Tabs({ current, place }: { current: ReportId; place: string }) {
  return (
    <nav aria-label="Reports" className="flex gap-5 overflow-x-auto border-b border-stone-200 print:hidden">
      {REPORTS.map((r) => (
        <Link
          key={r.id}
          href={reportHref(r.id, place)}
          aria-current={r.id === current ? "page" : undefined}
          className={cn(
            "whitespace-nowrap border-b-2 py-2 text-sm",
            r.id === current
              ? "border-brand-700 font-semibold text-brand-700"
              : "border-transparent font-medium text-stone-600 hover:text-stone-900",
          )}
        >
          {r.label}
        </Link>
      ))}
    </nav>
  );
}

const Loading = () => <Skeleton className="h-64 w-full rounded-lg" />;
const Failed = () => <p className="text-sm text-stone-600">This report couldn&apos;t be loaded. Refresh the page to try again.</p>;

type ReportProps = { node: PlaceNode };

function ByPlace({ node }: ReportProps) {
  const done = percent(node.done, node.total);
  // The place itself first, then everything inside it.
  const rows = flattenPlaces([node]);
  return (
    <>
      <PlaceHeader
        crumb="Reports"
        title={done === null ? "Nothing to read here yet" : `${done}% of readings are done`}
        facts={`${node.name}. ${node.done} of ${node.total} readings, ${plural(node.staff, "person", "people")}.`}
        actions={<DownloadButton path="places" params={{ place: node.key }} filename={`By place ${node.name}`} main />}
      />
      <Tabs current="places" place={node.key} />
      <PlainTable
        label="Readings done by place"
        columns={[
          { label: "Place" },
          { label: "Staff", align: "right" },
          { label: "Readings done" },
          { label: "Staff finished", align: "right" },
          { label: "Not started", align: "right" },
        ]}
        empty="No places here yet."
        rows={rows.map(({ node: n, depth }) => ({
          key: n.key,
          cells: [
            <span key="n" style={{ paddingLeft: depth * 16 }}>{n.name}</span>,
            n.staff,
            <ReadBar key="b" done={n.done} total={n.total} />,
            n.finished,
            n.not_started,
          ],
        }))}
      />
    </>
  );
}

function BySop({ node }: ReportProps) {
  const { data, isError } = usePlace(node.key);
  const behind = data?.sops.filter((s) => s.done < s.staff).length ?? 0;
  return (
    <>
      <PlaceHeader
        crumb="Reports"
        title={
          !data
            ? "By SOP"
            : data.sops.length === 0
              ? "No SOPs here yet"
              : behind === 0
                ? "Everyone has read every SOP"
                : `${behind} of ${plural(data.sops.length, "SOP")} still ${behind === 1 ? "has" : "have"} staff to read ${behind === 1 ? "it" : "them"}`
        }
        facts={`${node.name}.`}
        actions={<DownloadButton path="place" params={{ place: node.key }} filename={`By SOP ${node.name}`} main />}
      />
      <Tabs current="sops" place={node.key} />
      {isError ? <Failed /> : !data ? <Loading /> : (
        <PlainTable
          label="How each SOP is going"
          columns={[
            { label: "SOP" },
            { label: "Code" },
            { label: "Meant for", cellClassName: "min-w-40" },
            { label: "Type", cellClassName: "whitespace-nowrap" },
            { label: "Staff who have read it" },
            { label: "Reading", align: "right" },
            { label: "Not started", align: "right" },
          ]}
          empty="No SOPs here yet."
          rows={data.sops.map((s) => ({
            key: s.reference,
            cells: [
              <Link key="t" href={reportHref("unread", node.key, s.reference)} className="font-medium text-brand-700 hover:underline">{s.title}</Link>,
              s.code,
              s.audience,
              typeNames(s.types),
              <ReadBar key="b" done={s.done} total={s.staff} />,
              s.reading,
              s.not_started,
            ],
          }))}
        />
      )}
    </>
  );
}

function StillToRead({ node }: ReportProps) {
  const router = useRouter();
  const { data: place, isError: placeError } = usePlace(node.key);
  const asked = useSearchParams().get("sop");
  // Without a choice, start with the SOP the fewest people have read.
  const sop = place?.sops.find((s) => s.reference === asked) ?? place?.sops[0];
  const { data, isError } = useUnread(node.key, sop?.reference);
  const canRemind = new Set(data?.can_remind);
  const reminded = new Set(data?.reminded);
  return (
    <>
      <PlaceHeader
        crumb="Reports"
        title={
          place && !sop
            ? "No SOPs here yet"
            : !data
              ? "Still to read"
              : data.rows.length === 0
                ? "Everyone here has read it"
                : `${data.rows.length} of ${plural(data.staff, "person", "people")} ${data.rows.length === 1 ? "has" : "have"} not read it`
        }
        facts={sop ? `${sop.title}, ${sop.code}. ${node.name}.` : `${node.name}.`}
        actions={
          sop && (
            <>
              <RemindButton place={node.key} sop={sop.reference} count={canRemind.size} label={`Remind ${plural(canRemind.size, "person", "people")}`} />
              <DownloadButton path="unread" params={{ place: node.key, sop: sop.reference }} filename={`Still to read ${sop.title}`} main />
            </>
          )
        }
      />
      <Tabs current="unread" place={node.key} />
      {sop && (
        <label className="flex flex-wrap items-center gap-2.5 text-sm font-medium text-stone-900 print:hidden">
          SOP
          <select
            value={sop.reference}
            onChange={(e) => router.replace(reportHref("unread", node.key, e.target.value))}
            className="h-9 min-w-0 max-w-full rounded-md border border-stone-300 bg-white px-2.5 text-sm font-normal sm:min-w-72"
          >
            {place!.sops.map((s) => (
              <option key={s.reference} value={s.reference}>{s.title}</option>
            ))}
          </select>
        </label>
      )}
      {placeError || isError ? <Failed /> : !place || (sop && !data) ? <Loading /> : data && (
        <PlainTable
          label={`Staff still to read ${data.sop.title}`}
          columns={[
            { label: "Staff" },
            { label: "Department" },
            { label: "Progress" },
            { label: "Last opened" },
            { label: "Remind", align: "right", hideLabel: true },
          ]}
          empty="Nobody left."
          rows={data.rows.map((p) => ({
            key: p.reference,
            cells: [
              p.name,
              p.departments || "No department",
              p.progress,
              p.last_opened ? longDate(p.last_opened) : "Never",
              canRemind.has(p.reference) ? (
                <RemindButton key="r" place={node.key} sop={data.sop.reference} person={p.reference} count={1} label="Remind" />
              ) : (
                <span key="r" className="text-stone-600">{reminded.has(p.reference) ? "Reminded" : ""}</span>
              ),
            ],
          }))}
        />
      )}
    </>
  );
}

function NewStaff({ node }: ReportProps) {
  const { data, isError } = useJoiners(node.key);
  return (
    <>
      <PlaceHeader
        crumb="Reports"
        title={data ? `${data.length === 0 ? "Nobody was" : data.length === 1 ? "1 person was" : `${data.length} people were`} added in the last 30 days` : "New staff"}
        facts={`${node.name}.`}
        actions={<DownloadButton path="joiners" params={{ place: node.key }} filename={`New staff ${node.name}`} main />}
      />
      <Tabs current="joiners" place={node.key} />
      {isError ? <Failed /> : !data ? <Loading /> : (
        <PlainTable
          label="New staff and their reading"
          columns={[{ label: "Staff" }, { label: "Department" }, { label: "Added" }, { label: "Readings done" }]}
          empty="No new staff."
          rows={data.map((p) => ({
            key: p.reference,
            cells: [p.name, p.departments || "No department", longDate(p.joined), <ReadBar key="b" done={p.done} total={p.total} />],
          }))}
        />
      )}
    </>
  );
}

function SopsToFix({ node }: ReportProps) {
  const { role, can } = usePortal();
  const { data, isError } = useProblems(node.key);
  const count = new Set(data?.map((r) => r.reference)).size;
  return (
    <>
      <PlaceHeader
        crumb="Reports"
        title={data ? (count ? `${plural(count, "SOP needs", "SOPs need")} attention` : "No SOPs need attention") : "SOPs to fix"}
        facts={`${node.name}.`}
        actions={<DownloadButton path="problems" params={{ place: node.key }} filename={`SOPs to fix ${node.name}`} main />}
      />
      <Tabs current="problems" place={node.key} />
      {isError ? <Failed /> : !data ? <Loading /> : (
        <PlainTable
          label="SOPs that need attention"
          columns={[{ label: "SOP" }, { label: "Code" }, { label: "Problem" }, { label: "Last changed" }]}
          empty="Nothing to fix."
          rows={data.map((r) => ({
            key: r.reference + r.problem,
            cells: [
              <Link
                key="t"
                href={sopHref(role, r.reference) + (role !== "employee" && can("content.manage") ? "/edit" : "")}
                className="font-medium text-brand-700 hover:underline"
              >
                {r.title}
              </Link>,
              r.code,
              <span key="p" className="font-medium text-orange-800">{r.problem}</span>,
              longDate(r.updated_at),
            ],
          }))}
        />
      )}
    </>
  );
}

const VIEWS: Record<ReportId, (props: ReportProps) => React.ReactNode> = {
  places: ByPlace,
  sops: BySop,
  unread: StillToRead,
  joiners: NewStaff,
  problems: SopsToFix,
};

function ReportsPage() {
  const params = useSearchParams();
  const { data: roots, isLoading, isError } = usePlaces();
  const rows = flattenPlaces(roots ?? []);
  const row = rows.find((r) => r.node.key === params.get("place")) ?? rows[0];
  const report = REPORTS.find((r) => r.id === params.get("report"))?.id ?? "places";

  if (isLoading) return <Loading />;
  if (isError) return <Failed />;
  if (!row) return <PlaceHeader title="Reports" facts="You don't head an area, unit or department yet. Ask HR to choose you as head." />;

  const View = VIEWS[report];
  return (
    <PlacesFrame rows={rows} current={row.node.key} hrefFor={(place) => reportHref(report, place)}>
      <View node={row.node} />
    </PlacesFrame>
  );
}

export default function Page() {
  return (
    <Suspense>
      <ReportsPage />
    </Suspense>
  );
}
