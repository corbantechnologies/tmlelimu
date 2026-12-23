"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import HeadSelect from "@/components/private/HeadSelect";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchAreas } from "@/hooks/organisation/actions";
import { createUnit, updateUnit } from "@/services/organisation";

type UnitFormValue = { reference?: string; name: string; area: string; head: string | null };

/** Create or edit a unit: name, area, optional head. */
export default function UnitForm({
  unit,
  defaultArea,
  onSuccess,
  onCancel,
}: {
  unit?: UnitFormValue;
  defaultArea?: string;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const headers = useAxiosAuth();
  const { data: areas } = useFetchAreas();
  const [name, setName] = useState(unit?.name ?? "");
  const [area, setArea] = useState(unit?.area ?? defaultArea ?? "");
  const [head, setHead] = useState(unit?.head ?? "");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = { name, area, head: head || null };
      if (unit?.reference) await updateUnit(unit.reference, data, headers);
      else await createUnit(data, headers);
      toast.success(unit ? "Unit updated" : "Unit added");
      onSuccess();
    } catch (error: any) {
      const d = error?.response?.data;
      toast.error(d?.name?.[0] || d?.area?.[0] || d?.head?.[0] || d?.detail || "Couldn't save the unit");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="unit-name">Name*</Label>
        <Input id="unit-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. GKC" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="unit-area">Area*</Label>
        <select
          id="unit-area"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          required
          className="flex h-9 w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 shadow-xs focus-visible:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
        >
          <option value="">Choose an area</option>
          {(areas ?? []).map((a) => (
            <option key={a.reference} value={a.reference}>{a.name}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="unit-head">Head (optional)</Label>
        <HeadSelect id="unit-head" level="unit" value={head} onChange={setHead} />
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving} className="bg-brand-700 text-white hover:bg-brand-800">
          {saving ? "Saving..." : unit ? "Save" : "Add unit"}
        </Button>
      </div>
    </form>
  );
}
