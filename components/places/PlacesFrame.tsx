"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { PlaceKey, PlaceNode } from "@/services/reports";
import { cn } from "@/lib/utils";

type Row = { node: PlaceNode; depth: number; path: PlaceNode[] };

/** The tree as a flat list, each row with the places above it. */
export function flattenPlaces(roots: PlaceNode[], path: PlaceNode[] = []): Row[] {
  return roots.flatMap((node) => [
    { node, depth: path.length, path },
    ...flattenPlaces(node.children, [...path, node]),
  ]);
}

export function percent(done: number, total: number) {
  return total ? Math.round((100 * done) / total) : null;
}

/**
 * The page frame for Places and Reports: the tree of places on the left and
 * the chosen place on the right. On small screens the tree becomes a list box.
 */
export default function PlacesFrame({
  rows,
  current,
  hrefFor,
  addHref,
  children,
}: {
  rows: Row[];
  current?: PlaceKey;
  hrefFor: (place: PlaceKey) => string;
  addHref?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="-mx-3 -my-5 flex flex-col sm:-mx-4 sm:-my-4 lg:-mx-8 lg:min-h-[calc(100vh-3.25rem)] lg:flex-row">
      <nav
        aria-label="Places"
        className="hidden w-60 shrink-0 flex-col gap-0.5 border-r border-stone-200 bg-stone-50/70 px-2.5 py-3.5 lg:flex print:hidden"
      >
        <div className="flex justify-between px-2.5 pb-1.5 text-[13px] text-stone-600">
          <span>Places</span>
          <span>SOPs read</span>
        </div>
        {rows.map(({ node, depth }) => {
          const on = node.key === current;
          const done = percent(node.done, node.total);
          return (
            <Link
              key={node.key}
              href={hrefFor(node.key)}
              aria-current={on ? "page" : undefined}
              style={{ paddingLeft: 10 + depth * 16 }}
              className={cn(
                "flex min-h-8 items-center gap-2 rounded-md pr-2.5 text-sm",
                on ? "bg-brand-50 font-semibold text-brand-700" : "text-stone-900 hover:bg-stone-100",
              )}
            >
              <span className="min-w-0 flex-1 truncate">{node.name}</span>
              <span className="text-[13px] font-normal tabular-nums text-stone-600">{done === null ? "–" : `${done}%`}</span>
            </Link>
          );
        })}
        {addHref && (
          <Link
            href={addHref}
            className="mx-2.5 mt-2.5 inline-flex h-9 items-center gap-1.5 self-start rounded-md border border-stone-300 bg-white px-3 text-sm font-medium text-stone-900 hover:bg-stone-50"
          >
            <Plus className="h-4 w-4" aria-hidden /> Add a place
          </Link>
        )}
      </nav>
      <div className="min-w-0 flex-1 space-y-5 px-3 py-4 sm:px-4 lg:px-7">
        {rows.length > 1 && (
          <label className="flex items-center gap-3 text-sm font-medium text-stone-900 lg:hidden print:hidden">
            Place
            <select
              value={current}
              onChange={(e) => router.push(hrefFor(e.target.value))}
              className="h-9 min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-2.5 text-sm font-normal"
            >
              {rows.map(({ node, depth }) => (
                <option key={node.key} value={node.key}>
                  {"\u00a0\u00a0\u00a0".repeat(depth) + node.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {children}
      </div>
    </div>
  );
}
