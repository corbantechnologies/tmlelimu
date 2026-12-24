"use client";

import { Fragment } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePlaces } from "@/hooks/reports/actions";
import { usePortal } from "@/hooks/roles/usePortal";
import { flattenPlaces, manageHref, placeHref } from "@/lib/places";
import type { PlaceKey, PlaceNode } from "@/services/reports";
import { cn } from "@/lib/utils";

/** A list box of every place the person can see, to go straight to another one. */
export function PlaceSelect({
  label,
  current,
  hrefFor,
}: {
  label: string;
  current: PlaceKey;
  hrefFor: (node: PlaceNode) => string;
}) {
  const router = useRouter();
  const { data: roots } = usePlaces();
  const rows = flattenPlaces(roots ?? []);
  if (rows.length < 2) return null;
  return (
    <label className="flex w-full items-center gap-2.5 text-sm font-medium text-stone-900 sm:w-auto print:hidden">
      <span className="shrink-0">{label}</span>
      <select
        value={current}
        onChange={(e) => {
          const row = rows.find((r) => r.node.key === e.target.value);
          if (row) router.push(hrefFor(row.node));
        }}
        className="h-9 min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-2.5 text-sm font-normal sm:w-64 sm:flex-none"
      >
        {!rows.some((r) => r.node.key === current) && <option value={current}>Choose a place</option>}
        {rows.map(({ node, depth }) => (
          <option key={node.key} value={node.key}>
            {"\u00a0\u00a0\u00a0".repeat(depth) + node.name}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * The top of every page about one area, unit or department: where it sits,
 * and a way to another place. HR also gets tabs between how its reading is
 * going and the page where it is managed, so that the two read as one.
 */
export default function PlaceTop({
  level,
  reference,
  name,
  tab,
}: {
  level: PlaceNode["level"];
  reference: string;
  name: string;
  tab: "progress" | "manage";
}) {
  const { role, can } = usePortal();
  const { data: roots } = usePlaces();
  const key = `${level}:${reference}`;
  const path = flattenPlaces(roots ?? []).find((r) => r.node.key === key)?.path ?? [];
  const isHr = role === "hr" && can("organisation.manage");
  const managed = isHr && (level === "unit" || level === "department");

  const crumbs = path
    .filter((p) => p.level !== "group")
    .map((p) => ({ name: p.name, href: tab === "manage" ? manageHref(p) : placeHref(p.key) }));
  if (isHr) crumbs.unshift({ name: "Organisation", href: "/hr/organisation" });
  else if (path[0]?.level === "group") crumbs.unshift({ name: "Overview", href: "/places" });

  // Someone who runs a single department has nowhere else to go.
  if (crumbs.length === 0 && flattenPlaces(roots ?? []).length < 2) return null;

  return (
    <div className="space-y-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="text-sm text-stone-600">
            {crumbs.map((c) => (
              <Fragment key={c.href}>
                <Link href={c.href} className="font-medium text-brand-700 hover:underline">
                  {c.name}
                </Link>
                <span aria-hidden className="px-1.5 text-stone-400">/</span>
              </Fragment>
            ))}
            <span aria-current="page">{name}</span>
          </nav>
        )}
        <PlaceSelect
          label="Go to"
          current={key}
          hrefFor={(node) => (tab === "manage" ? manageHref(node) : placeHref(node.key))}
        />
      </div>
      {managed && (
        <nav aria-label={name} className="flex gap-5 border-b border-stone-200">
          {(
            [
              ["manage", level === "unit" ? "Departments and SOPs" : "Staff and SOPs", manageHref({ level, reference, key })],
              ["progress", "Reading progress", placeHref(key)],
            ] as const
          ).map(([id, label, href]) => (
            <Link
              key={id}
              href={href}
              aria-current={id === tab ? "page" : undefined}
              className={cn(
                "border-b-2 py-2 text-sm",
                id === tab
                  ? "border-brand-700 font-semibold text-brand-700"
                  : "border-transparent font-medium text-stone-600 hover:text-stone-900",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
