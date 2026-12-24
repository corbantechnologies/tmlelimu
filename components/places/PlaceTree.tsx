"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ReadBar } from "./parts";

export interface TreePlace {
  key: string;
  level: "area" | "unit" | "department";
  name: string;
  href: string;
  head: string | null;
  staff: number;
  done: number;
  total: number;
  inactive?: boolean;
  actions?: ReactNode;
  children: TreePlace[];
}

// Up to this many rows, everything starts open: there is little to scroll past.
const OPEN_ROWS = 40;

const countOf = (places: TreePlace[]): number => places.reduce((n, p) => n + 1 + countOf(p.children), 0);

/** Areas, their units and their departments in one table. Units open and close. */
export default function PlaceTree({
  label,
  places,
  empty,
  openAll,
}: {
  label: string;
  places: TreePlace[];
  empty: string;
  /** Show every department, for example while searching. */
  openAll?: boolean;
}) {
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const units = places.flatMap((p) => (p.level === "area" ? p.children : p.level === "unit" ? [p] : []));
  const openAtFirst = countOf(places) <= OPEN_ROWS;
  const isOpen = (p: TreePlace) => openAll || p.level !== "unit" || (toggled[p.key] ?? openAtFirst);
  const allOpen = units.every(isOpen);
  const hasActions = places.some((p) => p.actions);

  if (places.length === 0) return <p className="border-t border-stone-300 py-3 text-sm text-stone-600">{empty}</p>;

  const rowsOf = (list: TreePlace[], depth: number): ReactNode[] =>
    list.flatMap((p) => {
      const opens = p.level === "unit" && p.children.length > 0 && !openAll;
      return [
        <tr key={p.key} className={cn("border-b border-stone-200", p.level === "area" ? "bg-stone-50" : "hover:bg-stone-50")}>
          <th scope="row" className="min-w-52 py-1.5 pr-3 text-left font-normal" style={{ paddingLeft: 16 + depth * 24 }}>
            <span className="flex items-center gap-1">
              {opens ? (
                <button
                  type="button"
                  aria-expanded={isOpen(p)}
                  aria-label={`Departments in ${p.name}`}
                  onClick={() => setToggled({ ...toggled, [p.key]: !isOpen(p) })}
                  className="flex h-8 w-7 shrink-0 items-center justify-center rounded text-stone-600 hover:bg-stone-200"
                >
                  <ChevronRight className={cn("h-4 w-4", isOpen(p) && "rotate-90")} aria-hidden />
                </button>
              ) : (
                p.level !== "area" && <span className="w-7 shrink-0" />
              )}
              <Link
                href={p.href}
                className={cn(
                  "py-1.5 hover:underline",
                  p.inactive ? "text-stone-600" : "text-brand-700",
                  p.level === "department" ? "font-normal" : "font-semibold",
                )}
              >
                {p.name}
              </Link>
              {p.inactive && <span className="ml-1.5 text-[13px] text-stone-600">Inactive</span>}
            </span>
          </th>
          <td className="px-3 py-1.5">{p.head ?? <span className="text-stone-600">No head yet</span>}</td>
          <td className="px-3 py-1.5 text-right tabular-nums">{p.staff}</td>
          <td className="px-3 py-1.5 tabular-nums">
            <ReadBar done={p.done} total={p.total} />
          </td>
          {hasActions && <td className="px-2 py-1.5 text-right">{p.actions}</td>}
        </tr>,
        ...(isOpen(p) ? rowsOf(p.children, depth + 1) : []),
      ];
    });

  return (
    <div className="space-y-1">
      {!openAll && units.some((u) => u.children.length > 0) && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            className="h-8 px-2 text-sm text-brand-700"
            onClick={() => setToggled(Object.fromEntries(units.map((u) => [u.key, !allOpen])))}
          >
            {allOpen ? "Hide departments" : "Show all departments"}
          </Button>
        </div>
      )}
      <div className="relative overflow-x-auto rounded-lg border border-stone-200">
        <table aria-label={label} className="w-full min-w-[620px] bg-white text-sm text-stone-900 [&_tbody_tr:last-child]:border-0">
          <thead>
            <tr className="border-b border-stone-300 text-left text-[13px] text-stone-600 [&_th]:font-medium">
              <th scope="col" className="px-4 py-2">Name</th>
              <th scope="col" className="px-3 py-2">Head</th>
              <th scope="col" className="px-3 py-2 text-right">Staff</th>
              <th scope="col" className="px-3 py-2">SOPs read</th>
              {hasActions && <th scope="col" className="px-2 py-2"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>{rowsOf(places, 0)}</tbody>
        </table>
      </div>
    </div>
  );
}
