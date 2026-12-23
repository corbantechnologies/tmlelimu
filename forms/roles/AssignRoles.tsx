"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchRoles } from "@/hooks/roles/actions";
import { updateUserByHR, type User } from "@/services/accounts";

/** Tick the roles a person holds. */
export default function AssignRoles({ user, onSuccess, onCancel }: { user: User; onSuccess: () => void; onCancel: () => void }) {
  const headers = useAxiosAuth();
  const { data: roles, isLoading } = useFetchRoles();
  const [selected, setSelected] = useState<string[]>(user.roles.map((r) => r.reference));
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserByHR(user.reference, { role_references: selected }, headers);
      toast.success(`${user.first_name}'s roles updated`);
      onSuccess();
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Couldn't update the roles");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="max-h-80 divide-y divide-stone-100 overflow-y-auto rounded-md border border-stone-200 bg-white">
        {isLoading && <p className="px-3 py-2 text-sm text-stone-500">Loading roles...</p>}
        {(roles ?? []).map((role) => (
          <label key={role.reference} className="flex cursor-pointer items-start gap-2.5 px-3 py-2 text-sm hover:bg-stone-50">
            <Checkbox
              className="mt-0.5"
              checked={selected.includes(role.reference)}
              onCheckedChange={(on) =>
                setSelected(on ? [...selected, role.reference] : selected.filter((r) => r !== role.reference))
              }
            />
            <span>
              <span className="block font-medium text-stone-800">{role.name}</span>
              {role.description && <span className="block text-xs text-stone-500">{role.description}</span>}
            </span>
          </label>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving || isLoading} className="bg-brand-700 text-white hover:bg-brand-800">
          {saving ? "Saving..." : "Save roles"}
        </Button>
      </div>
    </form>
  );
}
