"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PlaceHeader, Section, plural } from "@/components/places/parts";
import { useFetchAccount } from "@/hooks/accounts/actions";
import { useFetchAssignedSops } from "@/hooks/sops/actions";
import type { Sops } from "@/services/sops";

const started = (sop: Sops) => !sop.has_read && sop.progress?.status === "Reading";

/** "PDF and video, you stopped at page 4 of 9". */
function facts(sop: Sops) {
  const assets = (sop.assets ?? []).filter((a) => a.is_active);
  const kinds = [...new Set(assets.map((a) => a.asset_type))].sort();
  const names = kinds.length ? kinds : sop.file ? ["pdf"] : [];
  if (names.length === 0) return "No file yet";
  const list = names.map((n) => (n === "pdf" ? "PDF" : n)).join(" and ").replace(/^./, (c) => c.toUpperCase());

  const pages = assets.find((a) => a.asset_type === "pdf")?.total_pages || (names.includes("pdf") ? sop.total_pages : 0);
  if (started(sop)) {
    const page = sop.progress.highest_page_read;
    const readingPdf = !sop.progress.last_asset_type || sop.progress.last_asset_type === "pdf";
    if (readingPdf && page && pages) return `${list}, you stopped at page ${page} of ${pages}`;
    return `${list}, ${sop.progress.completion_percent ?? 0}% done`;
  }
  return pages ? `${list}, ${plural(pages, "page")}` : list;
}

function SopRow({ sop, main }: { sop: Sops; main?: boolean }) {
  const href = `/employee/sops/${sop.reference}`;
  return (
    <li className="flex items-center gap-4 border-b border-stone-200 py-3.5">
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-medium text-stone-900">
          {sop.has_read ? <Link href={href} className="hover:text-brand-700 hover:underline">{sop.title}</Link> : sop.title}
        </h3>
        <p className="text-sm text-stone-600">{sop.code}, {facts(sop)}</p>
      </div>
      {sop.has_read ? (
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-brand-700">
          <Check className="h-[18px] w-[18px]" aria-hidden /> Read
        </span>
      ) : (
        <Button asChild variant={main ? "default" : "outline"} className="h-11 shrink-0 rounded-md px-4.5 sm:h-10">
          <Link href={href} aria-label={`${started(sop) ? "Continue" : "Start"} ${sop.title}`}>
            {started(sop) ? "Continue" : "Start"}
          </Link>
        </Button>
      )}
    </li>
  );
}

export default function MySopsPage() {
  const { data: account } = useFetchAccount();
  const { data: sops, isError } = useFetchAssignedSops();

  if (isError) return <p className="text-sm text-stone-600">Your SOPs couldn&apos;t be loaded. Refresh the page to try again.</p>;
  if (!sops) return <Skeleton className="mx-auto h-64 w-full max-w-5xl rounded-lg" />;

  // SOPs already started come first, so "Continue" is the first thing to press.
  const left = sops.filter((s) => !s.has_read).sort((a, b) => Number(started(b)) - Number(started(a)));
  const done = sops.filter((s) => s.has_read);
  const name = account?.first_name;
  const departments = account?.member_of?.join(" and ");
  const headline =
    sops.length === 0
      ? "you have no SOPs to read yet"
      : left.length === 0
        ? "you have read all your SOPs"
        : `you have ${plural(left.length, "SOP")} left to read`;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PlaceHeader
        title={name ? `${name}, ${headline}` : headline.replace(/^./, (c) => c.toUpperCase())}
        facts={account?.member_of && (departments || "You aren't in a department yet, so you only see SOPs for the whole group. Ask HR to add you.")}
      />
      {sops.length > 0 && (
        <div className="flex items-center gap-3.5 text-sm font-medium text-stone-900">
          <div aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
            <div className="h-full rounded-full bg-brand-700" style={{ width: `${(100 * done.length) / sops.length}%` }} />
          </div>
          {done.length} of {sops.length} read
        </div>
      )}
      {left.length > 0 && (
        <Section title="To read">
          <ul className="border-t border-stone-300">
            {left.map((sop, i) => <SopRow key={sop.reference} sop={sop} main={i === 0} />)}
          </ul>
        </Section>
      )}
      {done.length > 0 && (
        <Section title="Done">
          <ul className="border-t border-stone-300">
            {done.map((sop) => <SopRow key={sop.reference} sop={sop} />)}
          </ul>
        </Section>
      )}
    </div>
  );
}
