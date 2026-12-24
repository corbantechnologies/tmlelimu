"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, MoreHorizontal, Plus, Search, X } from "lucide-react";
import { PlaceHeader, plural } from "@/components/places/parts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import ChangePeople, { type ChangeKind } from "@/forms/accounts/ChangePeople";
import ResetPassword from "@/forms/accounts/ResetPassword";
import AssignRoles from "@/forms/roles/AssignRoles";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import { usePortal } from "@/hooks/roles/usePortal";
import { cn } from "@/lib/utils";
import type { User } from "@/services/accounts";

const PAGE = 50;
const FILTER = "h-9 max-w-52 rounded border border-stone-300 bg-white px-2.5 text-sm text-stone-900";

const STATUSES = {
  active: { label: "Active", test: (p: User) => p.is_active },
  waiting: { label: "Not activated yet", test: (p: User) => p.is_active && p.is_activated === false },
  inactive: { label: "Deactivated", test: (p: User) => !p.is_active },
};
type Status = keyof typeof STATUSES;
const NO_DEPARTMENT = "none";

const names = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

export default function EmployeesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can } = usePortal();
  const { data: people, isLoading, isError } = useFetchEmployees();

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState<Status | "">("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [change, setChange] = useState<{ kind: ChangeKind; people: User[] } | null>(null);
  const [rolesUser, setRolesUser] = useState<User | null>(null);
  const [passwordUser, setPasswordUser] = useState<User | null>(null);

  const matching = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return (people ?? []).filter((p) => {
      const text = `${p.first_name} ${p.last_name} ${p.email} ${p.payroll_no ?? ""}`.toLowerCase();
      return (
        words.every((w) => text.includes(w)) &&
        (!department ||
          (department === NO_DEPARTMENT ? !p.member_of?.length : p.member_of?.includes(department))) &&
        (!role || p.roles.some((r) => r.name === role)) &&
        (!status || STATUSES[status].test(p))
      );
    });
  }, [people, search, department, role, status]);

  const departments = useMemo(() => names((people ?? []).flatMap((p) => p.member_of ?? [])), [people]);
  const roles = useMemo(() => names((people ?? []).flatMap((p) => p.roles.map((r) => r.name))), [people]);

  const lastPage = Math.max(0, Math.ceil(matching.length / PAGE) - 1);
  const current = Math.min(page, lastPage);
  const rows = matching.slice(current * PAGE, (current + 1) * PAGE);
  const chosen = (people ?? []).filter((p) => selected.has(p.reference));
  const allChosen = matching.length > 0 && matching.every((p) => selected.has(p.reference));
  const filtered = !!(search || department || role || status);

  // Someone out of sight must never be changed by mistake, so a new filter starts a new selection.
  const filter = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(0);
    setSelected(new Set());
  };
  const choose = (list: User[], on: boolean) => {
    const next = new Set(selected);
    list.forEach((p) => (on ? next.add(p.reference) : next.delete(p.reference)));
    setSelected(next);
  };

  const canPeople = can("people.manage");
  const canRoles = canPeople && can("roles.manage");
  const canPlaces = can("organisation.manage");
  const bulk = (kind: ChangeKind) => () => setChange({ kind, people: chosen });

  return (
    <div className="space-y-4">
      <PlaceHeader
        title="Employees"
        facts={people && `${plural(people.length, "person", "people")} with an Elimu account. Tick several to change them together.`}
        actions={
          canPeople && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="h-9 rounded-md px-3.5">
                  <Plus aria-hidden /> Add <ChevronDown aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => router.push("/hr/employees/new")}>One employee</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/hr/employees/bulk")}>Several, typed in a form</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/hr/import")}>Many at once, from Excel</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/hr/employees/new-hr")}>An HR account</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" aria-hidden />
          <Input
            aria-label="Find a person"
            placeholder="Name, email or payroll number"
            className="pl-8"
            value={search}
            onChange={(e) => filter(setSearch)(e.target.value)}
          />
        </div>
        <select aria-label="Department" className={FILTER} value={department} onChange={(e) => filter(setDepartment)(e.target.value)}>
          <option value="">Every department</option>
          <option value={NO_DEPARTMENT}>No department</option>
          {departments.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select aria-label="Role" className={FILTER} value={role} onChange={(e) => filter(setRole)(e.target.value)}>
          <option value="">Every role</option>
          {roles.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select aria-label="Status" className={FILTER} value={status} onChange={(e) => filter(setStatus)(e.target.value as Status | "")}>
          <option value="">Any status</option>
          {(Object.keys(STATUSES) as Status[]).map((s) => <option key={s} value={s}>{STATUSES[s].label}</option>)}
        </select>
      </div>

      {chosen.length > 0 && (
        <div
          role="region"
          aria-label="Change the selected people"
          className="z-10 flex flex-wrap items-center gap-2 rounded-md border border-brand-200 bg-brand-50 px-3 py-2 sm:sticky sm:top-16"
        >
          <p className="mr-1 text-sm font-medium text-brand-700" role="status">{chosen.length} selected</p>
          {canRoles && <Button size="sm" variant="outline" onClick={bulk("role")}>Change roles</Button>}
          {canPlaces && <Button size="sm" variant="outline" onClick={bulk("department")}>Change department</Button>}
          {canPeople && chosen.some((p) => p.is_active && p.is_activated === false) && (
            <Button size="sm" variant="outline" onClick={bulk("invite")}>Send activation email</Button>
          )}
          {canPeople && chosen.some((p) => p.is_active) && (
            <Button size="sm" variant="outline" className="text-red-700" onClick={bulk("deactivate")}>Deactivate</Button>
          )}
          {canPeople && chosen.some((p) => !p.is_active) && (
            <Button size="sm" variant="outline" onClick={bulk("reactivate")}>Reactivate</Button>
          )}
          <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setSelected(new Set())}>
            <X aria-hidden /> Clear
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
      ) : isError ? (
        <p role="alert" className="text-sm text-red-700">The list couldn&apos;t be loaded. Refresh the page to try again.</p>
      ) : rows.length === 0 ? (
        <p className="border-t border-stone-300 py-3 text-sm text-stone-600">
          {filtered ? "Nobody matches these filters." : "No employees yet."}
        </p>
      ) : (
        <div className="relative overflow-x-auto">
          <table aria-label="Employees" className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-stone-300 text-left text-[13px] text-stone-600">
                <th scope="col" className="w-9 px-2 py-2">
                  <Checkbox
                    aria-label={`Select all ${matching.length}`}
                    checked={allChosen ? true : matching.some((p) => selected.has(p.reference)) ? "indeterminate" : false}
                    onCheckedChange={(on) => choose(matching, on === true)}
                  />
                </th>
                {["Name", "Payroll number", "Department", "Roles"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>
                ))}
                <th scope="col" className="w-12 px-3 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const name = `${p.first_name} ${p.last_name}`;
                return (
                  <tr key={p.reference} className={cn("border-b border-stone-200 last:border-0", selected.has(p.reference) && "bg-brand-50/60")}>
                    <td className="px-2 py-2">
                      <Checkbox
                        aria-label={`Select ${name}`}
                        checked={selected.has(p.reference)}
                        onCheckedChange={(on) => choose([p], on === true)}
                      />
                    </td>
                    <th scope="row" className="px-3 py-2 text-left font-medium text-stone-900">
                      {name}
                      {!p.is_active ? (
                        <span className="ml-2 text-[13px] font-normal text-red-700">Deactivated</span>
                      ) : (
                        p.is_activated === false && (
                          <span className="ml-2 text-[13px] font-normal text-orange-800">Not activated yet</span>
                        )
                      )}
                      <span className="block text-[13px] font-normal text-stone-600">{p.email}</span>
                    </th>
                    <td className="px-3 py-2 tabular-nums text-stone-900">{p.payroll_no || <span className="text-stone-500">None</span>}</td>
                    <td className="px-3 py-2 text-stone-900">
                      {p.member_of?.length ? p.member_of.map((d) => <span key={d} className="block">{d}</span>) : <span className="text-stone-500">None</span>}
                    </td>
                    <td className="px-3 py-2 text-stone-900">
                      {[p.is_superuser && "Superuser", ...p.roles.map((r) => r.name)].filter(Boolean).join(", ") || (
                        <span className="text-stone-500">None</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {canRoles && <DropdownMenuItem onSelect={() => setRolesUser(p)}>Change roles</DropdownMenuItem>}
                          {canPlaces && (
                            <DropdownMenuItem onSelect={() => setChange({ kind: "department", people: [p] })}>Change department</DropdownMenuItem>
                          )}
                          {canPeople && (
                            <>
                              <DropdownMenuItem onSelect={() => setPasswordUser(p)}>Reset password</DropdownMenuItem>
                              {p.is_active && p.is_activated === false && (
                                <DropdownMenuItem onSelect={() => setChange({ kind: "invite", people: [p] })}>Send activation email</DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                className={p.is_active ? "text-red-700" : ""}
                                onSelect={() => setChange({ kind: p.is_active ? "deactivate" : "reactivate", people: [p] })}
                              >
                                {p.is_active ? "Deactivate" : "Reactivate"}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {matching.length > PAGE && (
        <div className="flex items-center justify-between gap-3 text-sm text-stone-600">
          <span>
            {current * PAGE + 1} to {Math.min((current + 1) * PAGE, matching.length)} of {matching.length}
          </span>
          <span className="flex gap-2">
            <Button size="sm" variant="outline" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={current === lastPage} onClick={() => setPage(current + 1)}>Next</Button>
          </span>
        </div>
      )}

      {change && (
        <ChangePeople
          kind={change.kind}
          people={change.people}
          onClose={() => setChange(null)}
          onDone={() => {
            setChange(null);
            setSelected(new Set());
          }}
        />
      )}
      {passwordUser && <ResetPassword user={passwordUser} onClose={() => setPasswordUser(null)} />}
      <Dialog open={!!rolesUser} onOpenChange={(open) => !open && setRolesUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{rolesUser?.first_name} {rolesUser?.last_name}&apos;s roles</DialogTitle>
            <DialogDescription>They can do everything their ticked roles allow.</DialogDescription>
          </DialogHeader>
          {rolesUser && (
            <AssignRoles
              user={rolesUser}
              onSuccess={() => {
                setRolesUser(null);
                queryClient.invalidateQueries();
              }}
              onCancel={() => setRolesUser(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
