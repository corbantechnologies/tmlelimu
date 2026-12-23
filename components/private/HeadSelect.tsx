"use client";

import { useFetchPossibleHeads } from "@/hooks/accounts/actions";
import type { HeadLevel } from "@/services/roles";

/** A compact select of the people whose role lets them head this level. Empty = nobody. */
export default function HeadSelect({
  id,
  level,
  value,
  onChange,
  placeholder = "No one",
  disabled,
}: {
  id?: string;
  level: HeadLevel;
  value: string;
  onChange: (email: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const { data: people, isLoading } = useFetchPossibleHeads(level);
  const sorted = [...(people ?? [])].sort((a, b) =>
    `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`)
  );
  // Someone made head before their role changed stays selectable, so saving doesn't drop them.
  const missing = value && !isLoading && !sorted.some((p) => p.email === value);
  return (
    <>
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || isLoading}
      className="flex h-9 w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 shadow-xs focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100 disabled:opacity-60"
    >
      <option value="">{isLoading ? "Loading people..." : placeholder}</option>
      {missing && <option value={value}>{value}</option>}
      {sorted.map((p) => (
        <option key={p.email} value={p.email}>
          {p.first_name} {p.last_name} ({p.email})
        </option>
      ))}
    </select>
    {!isLoading && sorted.length === 0 && (
      <p className="text-xs text-stone-500">
        Nobody has a role that can head {level === "area" ? "an area" : `a ${level}`} yet. Give someone one from the Employees page.
      </p>
    )}
    </>
  );
}
