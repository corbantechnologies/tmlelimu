"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { plural } from "@/components/places/parts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchOrganisationTree } from "@/hooks/organisation/actions";
import { useFetchRoles } from "@/hooks/roles/actions";
import { errorMessage } from "@/lib/errors";
import type { User } from "@/services/accounts";
import { changePeople, type PeopleAction, type PeopleActionResult } from "@/services/bulk";

export type ChangeKind = "role" | "department" | "deactivate" | "reactivate" | "invite";

const CHOICES: Record<ChangeKind, { action: PeopleAction; label: string; hint: string }[]> = {
  role: [
    { action: "add_role", label: "Add a role", hint: "They keep the roles they have." },
    { action: "remove_role", label: "Take a role away", hint: "Their other roles stay." },
    { action: "replace_roles", label: "Replace all their roles", hint: "They end up with only this role." },
  ],
  department: [
    {
      action: "move_to_department",
      label: "Move to a department",
      hint: "They leave the departments they are in now. A head stays head.",
    },
    { action: "add_to_department", label: "Add to a department", hint: "They also stay where they are." },
    { action: "remove_from_department", label: "Take out of a department", hint: "Their other departments stay." },
  ],
  deactivate: [{ action: "deactivate", label: "Deactivate", hint: "" }],
  reactivate: [{ action: "reactivate", label: "Reactivate", hint: "" }],
  invite: [{ action: "invite", label: "Send emails", hint: "" }],
};

const TEXT: Record<ChangeKind, { title: (n: string) => string; description: string }> = {
  role: { title: (n) => `Change roles for ${n}`, description: "They can do everything their roles allow." },
  department: { title: (n) => `Change department for ${n}`, description: "Their SOPs change with their department." },
  deactivate: {
    title: (n) => `Deactivate ${n}?`,
    description:
      "They're signed out and can't sign in. Their reading history and badges are kept, and you can reactivate them later.",
  },
  reactivate: { title: (n) => `Reactivate ${n}?`, description: "They can sign in again with their old password." },
  invite: {
    title: (n) => `Email ${n}?`,
    description:
      "Each gets a link to choose a password. It works for 3 days. Anyone who has already activated their account is skipped.",
  },
};

const SELECT =
  "h-9 w-full rounded border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus-visible:outline-2 focus-visible:outline-brand-700";

/** One change to every selected person. Says who was skipped, and why. */
export default function ChangePeople({
  kind,
  people,
  onClose,
  onDone,
}: {
  kind: ChangeKind;
  people: User[];
  onClose: () => void;
  onDone: () => void;
}) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: roles } = useFetchRoles();
  const { data: tree } = useFetchOrganisationTree();
  const choices = CHOICES[kind];
  const [action, setAction] = useState<PeopleAction>(choices[0].action);
  const [target, setTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<PeopleActionResult | null>(null);

  const count =
    people.length === 1 ? `${people[0].first_name} ${people[0].last_name}` : plural(people.length, "person", "people");
  const needsTarget = kind === "role" || kind === "department";
  const chosen = choices.find((c) => c.action === action)!;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const answer = await changePeople(
        { action, people: people.map((p) => p.reference), ...(needsTarget && { [kind]: target }) },
        headers,
      );
      queryClient.invalidateQueries();
      if (answer.skipped.length) {
        setResult(answer);
      } else {
        toast.success(
          kind === "invite"
            ? `Emails are on their way to ${plural(answer.done, "person", "people")}.`
            : `${plural(answer.done, "person", "people")} updated.`,
        );
        onDone();
      }
    } catch (error) {
      toast.error(errorMessage(error, "The change couldn't be saved. Try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && (result ? onDone() : onClose())}>
      <DialogContent className="sm:max-w-md">
        {result ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {plural(result.done, "person", "people")} {kind === "invite" ? "emailed" : "updated"},{" "}
                {result.skipped.length} skipped
              </DialogTitle>
              <DialogDescription>Nothing changed for the people below.</DialogDescription>
            </DialogHeader>
            <ul className="max-h-72 divide-y divide-stone-200 overflow-y-auto rounded-md border border-stone-200">
              {result.skipped.map((s) => (
                <li key={s.email} className="px-3 py-2 text-sm">
                  <span className="font-medium text-stone-900">{s.name}</span>
                  <span className="block text-[13px] text-stone-600">{s.reason}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <Button type="button" onClick={onDone}>Done</Button>
            </div>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{TEXT[kind].title(count)}</DialogTitle>
              <DialogDescription>{TEXT[kind].description}</DialogDescription>
            </DialogHeader>
            {choices.length > 1 && (
              <fieldset className="space-y-2">
                <legend className="sr-only">What to change</legend>
                {choices.map((c) => (
                  <label key={c.action} className="flex cursor-pointer items-start gap-2.5 text-sm">
                    <input
                      type="radio"
                      name="action"
                      className="mt-1 accent-brand-700"
                      checked={action === c.action}
                      onChange={() => setAction(c.action)}
                    />
                    <span>
                      <span className="block font-medium text-stone-900">{c.label}</span>
                      <span className="block text-[13px] text-stone-600">{c.hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            {needsTarget && (
              <div className="space-y-1.5">
                <Label htmlFor="target">{kind === "role" ? "Role" : "Department"}</Label>
                <select id="target" required className={SELECT} value={target} onChange={(e) => setTarget(e.target.value)}>
                  <option value="">Choose a {kind}</option>
                  {kind === "role"
                    ? (roles ?? []).map((r) => <option key={r.reference} value={r.reference}>{r.name}</option>)
                    : (tree ?? []).flatMap((area) =>
                        area.units.map((unit) => {
                          const departments = unit.departments.filter((d) => d.is_active);
                          return departments.length ? (
                            <optgroup key={unit.reference} label={`${unit.name}, ${area.name}`}>
                              {departments.map((d) => (
                                <option key={d.reference} value={d.reference}>{d.name}</option>
                              ))}
                            </optgroup>
                          ) : null;
                        }),
                      )}
                </select>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
              <Button type="submit" variant={kind === "deactivate" ? "destructive" : "default"} disabled={saving}>
                {saving && <Loader2 className="animate-spin" />}
                {needsTarget ? "Save" : chosen.label}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
