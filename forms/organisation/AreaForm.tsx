"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import HeadSelect from "@/components/private/HeadSelect";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { createArea, updateArea } from "@/services/organisation";

type AreaFormValue = { reference?: string; name: string; head: string | null; description: string | null };

/** Create or edit an area: name, optional head (e.g. a director), description. */
export default function AreaForm({
  area,
  onSuccess,
  onCancel,
}: {
  area?: AreaFormValue;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const headers = useAxiosAuth();
  const [name, setName] = useState(area?.name ?? "");
  const [head, setHead] = useState(area?.head ?? "");
  const [description, setDescription] = useState(area?.description ?? "");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data: { name: string; head: string | null; description?: string } = { name, head: head || null };
      // The tree view doesn't load descriptions, so only send one that was typed.
      if (!area || description !== (area.description ?? "")) data.description = description;
      if (area?.reference) await updateArea(area.reference, data, headers);
      else await createArea(data, headers);
      toast.success(area ? "Area updated" : "Area added");
      onSuccess();
    } catch (error: any) {
      toast.error(error?.response?.data?.name?.[0] || error?.response?.data?.head?.[0] || error?.response?.data?.detail || "Couldn't save the area");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="area-name">Name*</Label>
        <Input id="area-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Mombasa" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="area-head">Head (optional)</Label>
        <HeadSelect id="area-head" level="area" value={head} onChange={setHead} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="area-description">Description</Label>
        <Input id="area-description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving} className="bg-brand-700 text-white hover:bg-brand-800">
          {saving ? "Saving..." : area ? "Save" : "Add area"}
        </Button>
      </div>
    </form>
  );
}
