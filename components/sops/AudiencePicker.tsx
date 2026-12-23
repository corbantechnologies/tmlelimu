"use client";

import { useMemo, useState } from "react";
import { Building2, Globe2, Network, Search } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useFetchDepartments } from "@/hooks/departments/actions";
import { useFetchUnits } from "@/hooks/organisation/actions";
import type { SOPAudience } from "@/services/sops";

export interface AudienceValue {
  audience: SOPAudience;
  unit_refs: string[];
  department_refs: string[];
}

const OPTIONS: { value: SOPAudience; label: string; hint: string; icon: typeof Globe2 }[] = [
  { value: "group", label: "Whole group", hint: "Everyone at Tamarind", icon: Globe2 },
  { value: "units", label: "Units", hint: "Everyone in the units you pick", icon: Network },
  { value: "departments", label: "Departments", hint: "Only the departments you pick", icon: Building2 },
];

/** Adds audience fields to an SOP FormData in the shape the API expects. */
export function appendAudience(formData: FormData, value: AudienceValue) {
  formData.append("audience", value.audience);
  if (value.audience === "units") {
    value.unit_refs.forEach((ref) => formData.append("unit_refs", ref));
  }
  if (value.audience === "departments") {
    value.department_refs.forEach((ref) => formData.append("department_refs", ref));
  }
}

/** Returns an error message when the chosen audience has nothing selected. */
export function audienceError(value: AudienceValue): string | null {
  if (value.audience === "units" && value.unit_refs.length === 0) return "Pick at least one unit.";
  if (value.audience === "departments" && value.department_refs.length === 0)
    return "Pick at least one department.";
  return null;
}

/** "Who is this for?" control for SOP forms: whole group, units or departments. */
export default function AudiencePicker({
  value,
  onChange,
  error,
}: {
  value: AudienceValue;
  onChange: (value: AudienceValue) => void;
  error?: string | null;
}) {
  const [search, setSearch] = useState("");
  const { data: units, isLoading: unitsLoading } = useFetchUnits();
  const { data: departments, isLoading: deptsLoading } = useFetchDepartments();

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (value.audience === "units") {
      return (units ?? [])
        .map((u) => ({ ref: u.reference, name: u.name, context: u.area_name }))
        .filter((i) => !q || `${i.name} ${i.context}`.toLowerCase().includes(q));
    }
    if (value.audience === "departments") {
      return (departments ?? [])
        .filter((d) => d.is_active)
        .map((d) => ({
          ref: d.reference,
          name: d.name,
          context: d.unit_detail ? `${d.unit_detail.name} · ${d.unit_detail.area.name}` : "No unit",
        }))
        .filter((i) => !q || `${i.name} ${i.context}`.toLowerCase().includes(q))
        .sort((a, b) => a.context.localeCompare(b.context) || a.name.localeCompare(b.name));
    }
    return [];
  }, [value.audience, units, departments, search]);

  const selected = value.audience === "units" ? value.unit_refs : value.department_refs;
  const loading = value.audience === "units" ? unitsLoading : deptsLoading;

  const toggle = (ref: string, checked: boolean) => {
    const next = checked ? [...selected, ref] : selected.filter((r) => r !== ref);
    onChange(
      value.audience === "units"
        ? { ...value, unit_refs: next }
        : { ...value, department_refs: next }
    );
  };

  return (
    <div className="space-y-2">
      <Label className="text-stone-700">Who is this for?</Label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup">
        {OPTIONS.map((opt) => {
          const active = value.audience === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setSearch("");
                onChange({ ...value, audience: opt.value });
              }}
              className={cn(
                "flex items-start gap-2 rounded-md border px-3 py-2 text-left transition-colors",
                active
                  ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                  : "border-stone-200 bg-white hover:border-stone-300"
              )}
            >
              <opt.icon className={cn("mt-0.5 h-4 w-4 shrink-0", active ? "text-brand-700" : "text-stone-400")} />
              <span>
                <span className="block text-sm font-medium text-stone-900">{opt.label}</span>
                <span className="block text-xs text-stone-500">{opt.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      {value.audience !== "group" && (
        <div className="space-y-2 pt-1">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
            <Input
              type="text"
              placeholder={value.audience === "units" ? "Search units..." : "Search departments or units..."}
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="max-h-52 space-y-0.5 overflow-y-auto rounded-md border border-stone-200 bg-stone-50/50 p-1">
            {loading ? (
              <p className="p-2 text-center text-sm text-stone-500">Loading...</p>
            ) : items.length === 0 ? (
              <p className="p-2 text-center text-sm text-stone-500">
                {value.audience === "units" ? "No units yet. Add them under Organisation." : "No departments found."}
              </p>
            ) : (
              items.map((item) => (
                <label
                  key={item.ref}
                  className="flex cursor-pointer items-center gap-2.5 rounded px-2 py-1.5 hover:bg-white"
                >
                  <Checkbox
                    checked={selected.includes(item.ref)}
                    onCheckedChange={(checked) => toggle(item.ref, checked === true)}
                    className="data-[state=checked]:border-brand-700 data-[state=checked]:bg-brand-700"
                  />
                  <span className="text-sm text-stone-800">{item.name}</span>
                  <span className="ml-auto truncate text-xs text-stone-400">{item.context}</span>
                </label>
              ))
            )}
          </div>
          <p className="text-xs text-stone-500">{selected.length} selected</p>
        </div>
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
