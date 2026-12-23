"use client";

import { useFetchUnits } from "@/hooks/organisation/actions";

/** A compact select listing every unit, labelled "Unit · Area". */
export default function UnitSelect({
  id = "unit",
  value,
  onChange,
  disabled,
  required,
}: {
  id?: string;
  value: string;
  onChange: (reference: string) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const { data: units, isLoading } = useFetchUnits();
  const sorted = [...(units ?? [])].sort(
    (a, b) => a.area_name.localeCompare(b.area_name) || a.name.localeCompare(b.name)
  );
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || isLoading}
      required={required}
      className="flex h-9 w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 shadow-xs focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100 disabled:opacity-60"
    >
      <option value="">{isLoading ? "Loading units..." : "Choose a unit"}</option>
      {sorted.map((u) => (
        <option key={u.reference} value={u.reference}>
          {u.name} · {u.area_name}
        </option>
      ))}
    </select>
  );
}
