"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus, Search } from "lucide-react";
import PlaceTree, { type TreePlace } from "@/components/places/PlaceTree";
import { PlaceHeader, plural } from "@/components/places/parts";
import { usePlaces } from "@/hooks/reports/actions";
import { flattenPlaces, manageHref, placeHref } from "@/lib/places";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import type { OrgTreeArea } from "@/services/organisation";

type DialogState =
  | { kind: "area"; area?: OrgTreeArea }
  | { kind: "unit"; areaRef?: string }
  | null;

/** The "Actions" menu at the end of a row. */
function RowActions({ name, children }: { name: string; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 px-2 text-sm" aria-label={`Actions for ${name}`}>
          Actions <ChevronDown className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function OrganisationPage() {
  const router = useRouter();
  const { data: tree, isLoading, isError } = useFetchOrganisationTree();
  const { data: places } = usePlaces();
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
    queryClient.invalidateQueries({ queryKey: ["reports"] });
  };

  const figures = new Map(flattenPlaces(places ?? []).map(({ node }) => [node.key, node]));
  const toRow = (
    level: TreePlace["level"],
    item: { name: string; reference: string; head: string | null; is_active: boolean },
    staff: number,
    actions: ReactNode,
    children: TreePlace[] = [],
  ): TreePlace => {
    const key = `${level}:${item.reference}`;
    const figure = figures.get(key);
    return {
      key,
      level,
      name: item.name,
      href: manageHref({ level, reference: item.reference, key }),
      head: figure?.head?.name ?? item.head,
      staff: figure?.staff ?? staff,
      done: figure?.done ?? 0,
      total: figure?.total ?? 0,
      inactive: !item.is_active,
      actions: <RowActions name={item.name}>{actions}</RowActions>,
      children,
    };
  };
  const rows = areas.map((area) =>
    toRow(
      "area",
      area,
      0,
      <>
        <DropdownMenuItem onSelect={() => setDialog({ kind: "unit", areaRef: area.reference })}>Add a unit</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setDialog({ kind: "area", area })}>Edit name or head</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => toggleArea(area)}>{area.is_active ? "Deactivate" : "Reactivate"}</DropdownMenuItem>
      </>,
      area.units.map((unit) =>
        toRow(
          "unit",
          unit,
          unit.departments.reduce((n, d) => n + d.staff_count, 0),
          <>
            <DropdownMenuItem onSelect={() => router.push(`/hr/organisation/units/${unit.reference}`)}>Open</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push(`/hr/departments/new?unit=${unit.reference}`)}>Add a department</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push(`/hr/sops/new?unit=${unit.reference}`)}>Add an SOP</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push(placeHref(`unit:${unit.reference}`))}>See reading progress</DropdownMenuItem>
          </>,
          [...unit.departments].sort((a, b) => a.name.localeCompare(b.name)).map((d) =>
            toRow(
              "department",
              d,
              d.staff_count,
              <>
                <DropdownMenuItem onSelect={() => router.push(`/hr/departments/${d.reference}`)}>Open staff and SOPs</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(`/hr/departments/${d.reference}/edit`)}>Edit</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(`/hr/sops/new?department=${d.reference}`)}>Add an SOP</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(placeHref(`department:${d.reference}`))}>See reading progress</DropdownMenuItem>
              </>,
            ),
          ),
        ),
      ),
    ),
  );

  return (
    <div className="space-y-4">
      <PlaceHeader
        title="Organisation"
        facts={
          tree &&
          `${plural(activeAreas.length, "area")}, ${plural(activeUnits.length, "unit")} and ${plural(deptCount, "department")}. Open one to manage its staff and SOPs.`
        }
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="h-9 rounded-md px-3.5">
                <Plus aria-hidden /> Add <ChevronDown aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setDialog({ kind: "area" })}>Area, such as Mombasa</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog({ kind: "unit" })}>Unit, such as GKC</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/hr/departments/new")}>Department, such as Kitchen</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/hr/import")}>Many at once, from Excel</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" aria-hidden />
          <Input
            aria-label="Find an area, unit or department"
            placeholder="Find an area, unit or department"
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {inactiveCount > 0 && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-stone-700">
            <Checkbox checked={showInactive} onCheckedChange={(on) => setShowInactive(on === true)} />
            Show inactive ({inactiveCount})
          </label>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : isError ? (
        <p className="text-sm text-stone-600">The organisation couldn&apos;t be loaded. Refresh the page to try again.</p>
      ) : (
        <PlaceTree
          label="Areas, units and departments"
          places={rows}
          openAll={!!q}
          empty={q ? "Nothing matches your search." : "No areas yet. Add an area, then its units and their departments."}
        />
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
                <DialogTitle>Add unit</DialogTitle>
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
