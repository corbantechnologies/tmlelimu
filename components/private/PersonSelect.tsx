"use client";

import { useFetchEmployees } from "@/hooks/accounts/actions";

/** A compact select of everyone with an account, by name and email. Empty = nobody. */
export default function PersonSelect({
  id,
  value,
  onChange,
  placeholder = "No one",
  disabled,
}: {
  id?: string;
  value: string;
  onChange: (email: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const { data: people, isLoading } = useFetchEmployees();
  const sorted = [...(people ?? [])].sort((a, b) =>
    `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`)
  );
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || isLoading}
      className="flex h-9 w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 shadow-xs focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100 disabled:opacity-60"
    >
      <option value="">{isLoading ? "Loading people..." : placeholder}</option>
      {sorted.map((p) => (
        <option key={p.email} value={p.email}>
          {p.first_name} {p.last_name} ({p.email})
        </option>
      ))}
    </select>
  );
}
