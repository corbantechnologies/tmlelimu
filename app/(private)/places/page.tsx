"use client";

import { Fragment, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ConfirmActive, { type ActiveTarget } from "@/components/private/ConfirmActive";
import PersonDialog from "@/components/places/PersonDialog";
import PlaceDialogs, { type PlaceDialogState } from "@/components/places/PlaceDialogs";
import PlaceTop from "@/components/places/PlaceTop";
import PlaceTree, { type TreePlace } from "@/components/places/PlaceTree";
import { flattenPlaces, placeHref } from "@/lib/places";
import {
  DownloadButton,
  PlaceHeader,
  PlainTable,
  ReadBar,
  RemindButton,
  Section,
  plural,
  typeNames,
  type Column,
} from "@/components/places/parts";
import { usePlace, usePlaces } from "@/hooks/reports/actions";
import { usePortal } from "@/hooks/roles/usePortal";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { updateArea } from "@/services/organisation";
import { newSopHref, sopHref } from "@/lib/portal";
import type { PlaceDetail, PlaceNode } from "@/services/reports";

const linkClass = "font-medium text-brand-700 hover:underline";

// With more SOPs than this, a column each would be too wide to read.
const MATRIX_MAX = 8;

const newDepartmentHref = (unit: PlaceNode) => `/hr/departments/new?unit=${unit.reference}`;

/** With canAdd, each unit's row has a button to add a department to it. */
const toTree = (node: PlaceNode, canAdd: boolean): TreePlace => ({
  ...node,
  level: node.level as TreePlace["level"],
  href: placeHref(node.key),
  head: node.head?.name ?? null,
  children: node.children.map((child) => toTree(child, canAdd)),
  actions: canAdd && node.level === "unit" && (
    <Button asChild variant="ghost" className="h-8 px-2 text-sm text-brand-700">
      <Link href={newDepartmentHref(node)} aria-label={`Add a department to ${node.name}`}>
        <Plus aria-hidden /> Department
      </Link>
    </Button>
  ),
});

function ChildPlaces({ node, canAdd }: { node: PlaceNode; canAdd: boolean }) {
  const title = { group: "Areas, units and departments", area: "Units and departments", unit: "Departments", department: "" }[node.level];
  const empty = {
    group: "No areas yet.",
    area: `No units in ${node.name} yet.${canAdd ? " Add the first one with the Add unit button above." : ""}`,
    unit: `No departments in ${node.name} yet.${canAdd ? " Add the first one with the Add department button above." : ""}`,
    department: "",
  }[node.level];
  return (
    <Section title={title}>
      <PlaceTree label={title} places={node.children.map((child) => toTree(child, canAdd))} empty={empty} />
    </Section>
  );
}

function Team({ place, onOpen }: { place: PlaceDetail; onOpen: (reference: string) => void }) {
  const titles = new Map(place.sops.map((s) => [s.reference, s.title]));
  const asMatrix = place.sops.length > 0 && place.sops.length <= MATRIX_MAX;
  const canRemind = new Set(place.can_remind);
  const reminded = new Set(place.reminded);
  const showReminders = canRemind.size + reminded.size > 0;

  const columns: Column[] = [
    { label: "Staff" },
    ...(asMatrix
      ? place.sops.map((s) => ({ label: s.title, align: "center" as const, className: "min-w-24" }))
      : [{ label: "Still to read" }]),
    { label: "Total", align: "right", className: "whitespace-nowrap" },
    ...(showReminders ? [{ label: "Remind", align: "right" as const, hideLabel: true }] : []),
  ];
  return (
    <Section
      title="Who has read what"
      action={
        <DownloadButton path="place" params={{ place: place.key, table: "people" }} filename={`${place.name} staff`} />
      }
    >
      <PlainTable
        label={`Who has read what in ${place.name}`}
        columns={columns}
        empty="No staff here yet."
        rows={place.people.map((person) => ({
          key: person.reference,
          cells: [
            <button key="n" type="button" onClick={() => onOpen(person.reference)} className="text-left font-medium hover:text-brand-700 hover:underline">
              {person.name}
            </button>,
            ...(asMatrix
              ? place.sops.map((sop) =>
                  person.read.includes(sop.reference) ? (
                    <Fragment key={sop.reference}>
                      <Check className="inline h-[18px] w-[18px] text-brand-700" aria-hidden />
                      <span className="sr-only">Read</span>
                    </Fragment>
                  ) : person.left.includes(sop.reference) ? (
                    <span key={sop.reference} className="text-[13px] font-medium text-orange-800">Not yet</span>
                  ) : (
                    <span key={sop.reference} className="text-[13px] text-stone-600">Not theirs</span>
                  ),
                )
              : [
                  <span key="left" className="line-clamp-2 text-stone-600">
                    {person.left.map((r) => titles.get(r)).join(", ") || "All read"}
                  </span>,
                ]),
            <span key="t" className="whitespace-nowrap">{person.done} of {person.total}</span>,
            ...(showReminders
              ? [
                  canRemind.has(person.reference) ? (
                    <RemindButton key="r" place={place.key} person={person.reference} count={1} label="Remind" />
                  ) : (
                    <span key="r" className="inline-flex h-9 items-center text-stone-600">
                      {reminded.has(person.reference) ? "Reminded" : person.left.length === 0 ? "All read" : ""}
                    </span>
                  ),
                ]
              : []),
          ],
        }))}
      />
    </Section>
  );
}

function PlaceSops({ place }: { place: PlaceDetail }) {
  const { role } = usePortal();
  const canRemind = new Set(place.can_remind);
  const showReminders = canRemind.size > 0 && place.level !== "department";
  return (
    <Section title={place.level === "group" ? "SOPs" : `SOPs that reach ${place.name}`}>
      <PlainTable
        label={`SOPs that reach ${place.name}`}
        columns={[
          { label: "SOP" },
          { label: "Code" },
          { label: "Meant for", cellClassName: "min-w-40" },
          { label: "Type", cellClassName: "whitespace-nowrap" },
          { label: "Staff who have read it" },
          ...(showReminders ? [{ label: "Remind", align: "right" as const, hideLabel: true }] : []),
        ]}
        empty="No SOPs here yet."
        rows={place.sops.map((sop) => {
          const waiting = place.people.filter((p) => canRemind.has(p.reference) && p.left.includes(sop.reference)).length;
          return {
            key: sop.reference,
            cells: [
              <Link key="t" href={sopHref(role, sop.reference)} className={linkClass}>{sop.title}</Link>,
              sop.code,
              sop.audience,
              typeNames(sop.types),
              <ReadBar key="b" done={sop.done} total={sop.staff} />,
              ...(showReminders
                ? [<RemindButton key="r" place={place.key} sop={sop.reference} count={waiting} label={`Remind ${waiting}`} />]
                : []),
            ],
          };
        })}
      />
    </Section>
  );
}

/** Rename the area, change its head or deactivate it. Areas have no other page for this. */
function AreaActions({ area, onEdit }: { area: PlaceNode; onEdit: () => void }) {
  const router = useRouter();
  const headers = useAxiosAuth();
  const [toggling, setToggling] = useState<ActiveTarget | null>(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="h-9 rounded-md px-3.5">
            Actions <ChevronDown aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}>Edit name or head</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => router.push("/hr/import")}>Add many from Excel</DropdownMenuItem>
          <DropdownMenuItem
            className="text-red-700"
            onSelect={() =>
              setToggling({
                name: area.name,
                isActive: true,
                description:
                  "It's hidden from the Organisation page. Its units must be inactive or moved first. You can reactivate it later.",
                save: async (is_active) => {
                  await updateArea(area.reference!, { is_active }, headers);
                  router.push("/hr/organisation");
                },
              })
            }
          >
            Deactivate
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmActive target={toggling} onClose={() => setToggling(null)} />
    </>
  );
}

function PlacesPage() {
  const { role, can } = usePortal();
  const { data: roots, isLoading, isError } = usePlaces();
  const rows = flattenPlaces(roots ?? []);
  const asked = useSearchParams().get("at");
  const row = rows.find((r) => r.node.key === asked) ?? rows[0];
  const { data: place, isError: placeError } = usePlace(row?.node.key);
  const [person, setPerson] = useState<string | null>(null);
  const [dialog, setDialog] = useState<PlaceDialogState>(null);

  if (isLoading) return <Skeleton className="h-64 w-full rounded-lg" />;
  if (isError) return <p className="text-sm text-stone-600">Your places couldn&apos;t be loaded. Refresh the page to try again.</p>;
  if (!row) {
    return (
      <PlaceHeader title="Places" facts="You don't head an area, unit or department yet. Ask HR to choose you as head." />
    );
  }

  const { node } = row;
  const isDepartment = node.level === "department";
  const canOrganise = role === "hr" && can("organisation.manage");
  // The main button is the thing this level is built from.
  const canAddHere = canOrganise && (node.level === "area" || node.level === "unit");
  const waiting = place?.can_remind.length ?? 0;
  const headline = isDepartment ? (place?.people.filter((p) => p.left.length > 0).length ?? 0) : 0;
  const inside =
    node.level === "unit"
      ? ` in ${plural(node.children.length, "department")}`
      : node.level === "area"
        ? ` in ${plural(node.children.length, "unit")}`
        : node.level === "group"
          ? ` in ${plural(node.children.reduce((n, a) => n + a.children.length, 0), "unit")}`
          : "";

  return (
    <div className="space-y-5">
      {node.level !== "group" && <PlaceTop level={node.level} reference={node.reference!} name={node.name} tab="progress" />}
      <PlaceHeader
        title={node.level === "group" ? "Overview" : node.name}
        facts={
          <>
            {node.level === "group" ? `${node.name}. ` : node.head ? `Head: ${node.head.name}. ` : "No head yet. "}
            {plural(node.staff, "person", "people")}
            {inside}, {node.done} of {node.total} readings done.
            {isDepartment && headline > 0 && ` ${headline} still ${headline === 1 ? "has" : "have"} SOPs to read.`}
          </>
        }
        actions={
          <>
            {canOrganise && node.level === "area" && (
              <AreaActions
                area={node}
                onEdit={() =>
                  setDialog({ kind: "area", area: { name: node.name, reference: node.reference!, head: node.head?.email ?? null } })
                }
              />
            )}
            {role !== "employee" && can("content.manage") && (
              <Button asChild variant={canAddHere || (isDepartment && waiting) ? "outline" : "default"} className="h-9 rounded-md px-3.5">
                <Link href={newSopHref(role, node)}>
                  <Plus aria-hidden />
                  {node.level === "unit" || isDepartment ? `New SOP for ${node.name}` : "New SOP"}
                </Link>
              </Button>
            )}
            {canOrganise && node.level === "area" && (
              <Button
                className="h-9 rounded-md px-3.5"
                onClick={() => setDialog({ kind: "unit", area: { name: node.name, reference: node.reference! } })}
              >
                <Plus aria-hidden /> Add unit
              </Button>
            )}
            {canOrganise && node.level === "unit" && (
              <Button asChild className="h-9 rounded-md px-3.5">
                <Link href={newDepartmentHref(node)}>
                  <Plus aria-hidden /> Add department
                </Link>
              </Button>
            )}
            {isDepartment && (
              <RemindButton place={node.key} count={waiting} label={`Remind ${waiting === 1 ? "1 person" : `${waiting} people`}`} main />
            )}
          </>
        }
      />
      {!isDepartment && <ChildPlaces node={node} canAdd={canOrganise} />}
      {placeError ? (
        <p className="text-sm text-stone-600">The SOPs couldn&apos;t be loaded. Refresh the page to try again.</p>
      ) : !place ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (
        <>
          {isDepartment && <Team place={place} onOpen={setPerson} />}
          <PlaceSops place={place} />
        </>
      )}
      <PlaceDialogs dialog={dialog} onClose={() => setDialog(null)} />
      {person && place && <PersonDialog place={place} reference={person} onClose={() => setPerson(null)} />}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <PlacesPage />
    </Suspense>
  );
}
