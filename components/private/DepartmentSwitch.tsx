"use client";

import type { DepartmentMinified } from "@/services/departments";

/** Lets someone who runs several departments pick which one to look at. Hidden for one. */
export default function DepartmentSwitch({
  departments,
  value,
  onChange,
}: {
  departments: DepartmentMinified[];
  value?: string;
  onChange: (reference: string) => void;
}) {
  if (departments.length < 2) return null;
  return (
    <select
      aria-label="Department"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="flex h-9 rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 shadow-xs focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
    >
      {departments.map((d) => (
        <option key={d.reference} value={d.reference}>
          {d.name}{d.unit_detail ? ` · ${d.unit_detail.name}` : ""}
        </option>
      ))}
    </select>
  );
}
