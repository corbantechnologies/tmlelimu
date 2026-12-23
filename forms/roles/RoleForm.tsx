"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchPermissions } from "@/hooks/roles/actions";
import { createRole, updateRole, HEAD_LEVELS, WORKSPACES, type HeadLevel, type Role, type Workspace } from "@/services/roles";

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);

/** Create or edit a role: name, permissions, what its holders can head, and the screens it opens. */
export default function RoleForm({
  role,
  onSuccess,
  onCancel,
}: {
  role?: Role;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const headers = useAxiosAuth();
  const { data: catalogue, isLoading } = useFetchPermissions();
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? []);
  const [canHead, setCanHead] = useState<HeadLevel[]>(role?.can_head ?? []);
  const [workspace, setWorkspace] = useState<Workspace>(role?.workspace ?? "employee");
  const [saving, setSaving] = useState(false);
  const locked = !!role?.is_locked;

  const groups = [...new Set((catalogue ?? []).map((p) => p.group))];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = { name: name.trim(), description, permissions, can_head: canHead, workspace };
      if (role) await updateRole(role.reference, data, headers);
      else await createRole(data, headers);
      toast.success(role ? "Role updated" : "Role added");
      onSuccess();
    } catch (error: any) {
      const d = error?.response?.data;
      toast.error(d?.name?.[0] || d?.permissions?.[0] || d?.workspace?.[0] || d?.detail || "Couldn't save the role");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="role-name">Name*</Label>
          <Input id="role-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="e.g. Training Coordinator" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="role-description">Description</Label>
          <Input id="role-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={255} />
        </div>
      </div>

      <fieldset className="space-y-3" disabled={locked}>
        <legend className="text-sm font-medium text-stone-900">What can they do?</legend>
        {locked && <p className="text-xs text-stone-500">{role?.name} always has every permission, so nobody can lock HR out.</p>}
        {isLoading && <p className="text-sm text-stone-500">Loading permissions...</p>}
        {groups.map((group) => (
          <div key={group} className="rounded-md border border-stone-200">
            <p className="border-b border-stone-100 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-600">{group}</p>
            {(catalogue ?? []).filter((p) => p.group === group).map((p) => (
              <label key={p.code} className="flex cursor-pointer items-start gap-2.5 px-3 py-2 text-sm hover:bg-stone-50">
                <Checkbox
                  className="mt-0.5"
                  checked={permissions.includes(p.code)}
                  onCheckedChange={() => setPermissions(toggle(permissions, p.code))}
                  disabled={locked}
                />
                <span>
                  <span className="block font-medium text-stone-800">{p.label}</span>
                  <span className="block text-xs text-stone-500">{p.description}</span>
                </span>
              </label>
            ))}
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-stone-900">What can they be made head of?</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {HEAD_LEVELS.map((level) => (
            <label key={level.value} className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
              <Checkbox checked={canHead.includes(level.value)} onCheckedChange={() => setCanHead(toggle(canHead, level.value))} />
              {level.label}
            </label>
          ))}
        </div>
        <p className="text-xs text-stone-500">Only people with a ticked role show up when you choose a head.</p>
      </fieldset>

      <fieldset className="space-y-2" disabled={locked}>
        <legend className="text-sm font-medium text-stone-900">Which screens do they get?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {WORKSPACES.map((w) => (
            <label
              key={w.value}
              className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-sm ${
                workspace === w.value ? "border-brand-500 bg-brand-50" : "border-stone-200 hover:bg-stone-50"
              }`}
            >
              <input
                type="radio"
                name="workspace"
                value={w.value}
                checked={workspace === w.value}
                onChange={() => setWorkspace(w.value)}
                className="mt-1 accent-brand-700"
              />
              <span>
                <span className="block font-medium text-stone-800">{w.label}</span>
                <span className="block text-xs text-stone-500">{w.description}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-xs text-stone-500">Someone with several roles gets the widest set of screens among them.</p>
      </fieldset>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving || isLoading} className="bg-brand-700 text-white hover:bg-brand-800">
          {saving ? "Saving..." : role ? "Save" : "Add role"}
        </Button>
      </div>
    </form>
  );
}
