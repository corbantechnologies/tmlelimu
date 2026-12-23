"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, ChevronRight, Eye, EyeOff, MapPin, Network, Pencil, Plus, Search, Users } from "lucide-react";
import { PageHeader, StatCard } from "@/components/private/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import ConfirmActive, { type ActiveTarget } from "@/components/private/ConfirmActive";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { updateArea } from "@/services/organisation";
import AreaForm from "@/forms/organisation/AreaForm";
import UnitForm from "@/forms/organisation/UnitForm";
import { useFetchOrganisationTree } from "@/hooks/organisation/actions";
import type { OrgTreeArea, OrgTreeUnit } from "@/services/organisation";

type DialogState =
  | { kind: "area"; area?: OrgTreeArea }
  | { kind: "unit"; unit?: OrgTreeUnit; areaRef?: string }
  | null;

function InactiveTag() {
  return <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-500">Inactive</span>;
}

export default function OrganisationPage() {
  const { data: tree, isLoading } = useFetchOrganisationTree();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [search, setSearch] = useState("");

  const headers = useAxiosAuth();
  const [showInactive, setShowInactive] = useState(false);
  const [toggling, setToggling] = useState<ActiveTarget | null>(null);

  // Everything inactive, for the "Show inactive" count.
  const inactiveCount = (tree ?? []).reduce(
    (n, a) =>
      n + (a.is_active ? 0 : 1) +
      a.units.reduce((m, u) => m + (u.is_active ? 0 : 1) + u.departments.filter((d) => !d.is_active).length, 0),
    0
  );
  const visible = (tree ?? [])
    .filter((a) => showInactive || a.is_active)
    .map((a) => ({
      ...a,
      units: a.units
        .filter((u) => showInactive || u.is_active)
        .map((u) => ({ ...u, departments: u.departments.filter((d) => showInactive || d.is_active) })),
    }));

  const toggleArea = (area: OrgTreeArea) =>
    setToggling({
      name: area.name,
      isActive: area.is_active,
      description: area.is_active
        ? "It's hidden from the Organisation page. Its units must be inactive or moved first. You can reactivate it later."
        : "It shows on the Organisation page again. Reactivate its units separately.",
      save: (is_active) => updateArea(area.reference, { is_active }, headers),
    });

  const q = search.trim().toLowerCase();
  const areas = visible
    .map((area) => {
      if (!q || area.name.toLowerCase().includes(q)) return area;
      const units = area.units.filter(
        (u) => u.name.toLowerCase().includes(q) || u.departments.some((d) => d.name.toLowerCase().includes(q))
      );
      return { ...area, units };
    })
    .filter((area) => !q || area.units.length > 0 || area.name.toLowerCase().includes(q));

  const activeAreas = (tree ?? []).filter((a) => a.is_active);
  const activeUnits = activeAreas.flatMap((a) => a.units.filter((u) => u.is_active));
  const deptCount = activeUnits.reduce((n, u) => n + u.departments.filter((d) => d.is_active).length, 0);

  const done = () => {
    setDialog(null);
    queryClient.invalidateQueries({ queryKey: ["organisation-tree"] });
    queryClient.invalidateQueries({ queryKey: ["areas"] });
    queryClient.invalidateQueries({ queryKey: ["units"] });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Organisation"
        description="Areas group units, and units hold departments. SOPs can target the whole group, units or departments."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "area" })}>
              <Plus className="h-4 w-4" /> Area
            </Button>
            <Button size="sm" className="bg-brand-700 text-white hover:bg-brand-800" onClick={() => setDialog({ kind: "unit" })}>
              <Plus className="h-4 w-4" /> Unit
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Areas" value={tree ? activeAreas.length : "–"} icon={MapPin} />
        <StatCard label="Units" value={activeUnits.length} icon={Network} />
        <StatCard label="Departments" value={deptCount} icon={Building2} />
      </div>

      <div className="flex flex-wrap items-center gap-4">
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
        <Input placeholder="Search areas, units or departments..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {inactiveCount > 0 && (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-600">
          <Checkbox checked={showInactive} onCheckedChange={(on) => setShowInactive(on === true)} />
          Show inactive ({inactiveCount})
        </label>
      )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
        </div>
      ) : areas.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">
          {q ? "Nothing matches your search." : "No areas yet. Add an area, then its units."}
        </div>
      ) : (
        <div className="space-y-3">
          {areas.map((area) => (
            <section key={area.reference} className={`rounded-lg border border-stone-200 bg-white shadow-xs ${area.is_active ? "" : "opacity-70"}`}>
              <header className="flex items-center gap-2 border-b border-stone-100 px-4 py-2.5">
                <MapPin className="h-4 w-4 text-brand-700" />
                <h2 className="text-sm font-semibold text-stone-900">{area.name}</h2>
                {!area.is_active && <InactiveTag />}
                <span className="text-xs text-stone-500">
                  {area.units.length} {area.units.length === 1 ? "unit" : "units"}
                  {area.head && <> · Head: {area.head}</>}
                </span>
                <div className="ml-auto flex items-center gap-1">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setDialog({ kind: "unit", areaRef: area.reference })}>
                    <Plus className="h-3.5 w-3.5" /> Unit
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0" aria-label={`Edit ${area.name}`} onClick={() => setDialog({ kind: "area", area })}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    aria-label={`${area.is_active ? "Deactivate" : "Reactivate"} ${area.name}`}
                    title={area.is_active ? "Deactivate" : "Reactivate"}
                    onClick={() => toggleArea(area)}
                  >
                    {area.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </header>
              {area.units.length === 0 ? (
                <p className="px-4 py-3 text-sm text-stone-500">No units in this area yet.</p>
              ) : (
                <ul className="divide-y divide-stone-100">
                  {area.units.map((unit) => {
                    const staff = unit.departments.reduce((n, d) => n + d.staff_count, 0);
                    return (
                      <li key={unit.reference} className="flex flex-col gap-2 px-4 py-2.5 md:flex-row md:items-center">
                        <Link href={`/hr/organisation/units/${unit.reference}`} className="group flex min-w-44 items-center gap-2">
                          <Network className="h-4 w-4 text-stone-400" />
                          <span className="text-sm font-medium text-stone-900 group-hover:text-brand-700 group-hover:underline">{unit.name}</span>
                          {!unit.is_active && <InactiveTag />}
                          <span className="flex items-center gap-1 text-xs text-stone-500">
                            <Users className="h-3 w-3" /> {staff}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-stone-300" />
                        </Link>
                        <div className="flex flex-1 flex-wrap items-center gap-1.5">
                          {unit.departments.map((d) => (
                            <Link
                              key={d.reference}
                              href={`/hr/departments/${d.reference}`}
                              className={`rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 ${d.is_active ? "text-stone-700" : "text-stone-400 line-through"}`}
                            >
                              {d.name} <span className="text-stone-400">{d.staff_count}</span>
                            </Link>
                          ))}
                          <Link
                            href={`/hr/departments/new?unit=${unit.reference}`}
                            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium text-brand-700 hover:bg-brand-50"
                          >
                            <Plus className="h-3 w-3" /> Department
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      <ConfirmActive target={toggling} onClose={() => setToggling(null)} />

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          {dialog?.kind === "area" && (
            <>
              <DialogHeader>
                <DialogTitle>{dialog.area ? `Edit ${dialog.area.name}` : "Add area"}</DialogTitle>
                <DialogDescription>An area groups units, for example Mombasa.</DialogDescription>
              </DialogHeader>
              <AreaForm
                area={dialog.area && { reference: dialog.area.reference, name: dialog.area.name, head: dialog.area.head, description: null }}
                onSuccess={done}
                onCancel={() => setDialog(null)}
              />
            </>
          )}
          {dialog?.kind === "unit" && (
            <>
              <DialogHeader>
                <DialogTitle>{dialog.unit ? `Edit ${dialog.unit.name}` : "Add unit"}</DialogTitle>
                <DialogDescription>A unit is a business inside an area, for example GKC.</DialogDescription>
              </DialogHeader>
              <UnitForm defaultArea={dialog.areaRef} onSuccess={done} onCancel={() => setDialog(null)} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
