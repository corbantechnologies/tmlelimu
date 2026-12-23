"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2, Eye, EyeOff, FileText, Pencil, Plus, Users } from "lucide-react";
import { PageHeader, StatCard } from "@/components/private/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ConfirmActive, { type ActiveTarget } from "@/components/private/ConfirmActive";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { updateUnit } from "@/services/organisation";
import UnitForm from "@/forms/organisation/UnitForm";
import { useFetchUnit } from "@/hooks/organisation/actions";

export default function UnitDetailPage() {
  const { reference } = useParams();
  const ref = reference as string;
  const { data: unit, isLoading } = useFetchUnit(ref);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const headers = useAxiosAuth();
  const [toggling, setToggling] = useState<ActiveTarget | null>(null);

  if (isLoading || !unit) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/hr/organisation" className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-brand-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Organisation
      </Link>
      <PageHeader
        title={unit.is_active ? unit.name : `${unit.name} (inactive)`}
        description={`${unit.area_name}${unit.head ? ` · Head: ${unit.head}` : ""}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setToggling({
                  name: unit.name,
                  isActive: unit.is_active,
                  description: unit.is_active
                    ? "It's hidden from the Organisation page and its unit SOPs stop reaching people. Its departments must be inactive or moved first. You can reactivate it later."
                    : "It shows on the Organisation page again. Reactivate its departments separately.",
                  save: (is_active) => updateUnit(unit.reference, { is_active }, headers),
                })
              }
            >
              {unit.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {unit.is_active ? "Deactivate" : "Reactivate"}
            </Button>
            <Button asChild size="sm" className="bg-brand-700 text-white hover:bg-brand-800">
              <Link href={`/hr/sops/new?unit=${unit.reference}`}>
                <Plus className="h-4 w-4" /> Unit SOP
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Departments" value={unit.departments.length} icon={Building2} />
        <StatCard label="People" value={unit.staff_count} icon={Users} />
        <StatCard label="Unit SOPs" value={unit.sops.length} icon={FileText} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-stone-200 bg-white shadow-xs">
          <header className="flex items-center justify-between border-b border-stone-100 px-4 py-2.5">
            <h2 className="text-sm font-semibold text-stone-900">Departments</h2>
            <Link href={`/hr/departments/new?unit=${unit.reference}`} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
              <Plus className="h-3 w-3" /> Department
            </Link>
          </header>
          {unit.departments.length === 0 ? (
            <p className="px-4 py-3 text-sm text-stone-500">No departments yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {unit.departments.map((d) => (
                <li key={d.reference}>
                  <Link href={`/hr/departments/${d.reference}`} className="flex items-center gap-3 px-4 py-2 hover:bg-stone-50">
                    <span className="text-sm font-medium text-stone-900">{d.name}</span>
                    <span className="text-xs text-stone-500">{d.head ?? "No head"}</span>
                    <span className="ml-auto text-xs text-stone-500">{d.staff_count} staff</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-stone-200 bg-white shadow-xs">
          <header className="border-b border-stone-100 px-4 py-2.5">
            <h2 className="text-sm font-semibold text-stone-900">Unit SOPs</h2>
            <p className="text-xs text-stone-500">Everyone in every department of {unit.name} must read these.</p>
          </header>
          {unit.sops.length === 0 ? (
            <p className="px-4 py-3 text-sm text-stone-500">No unit SOPs yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {unit.sops.map((s) => (
                <li key={s.reference}>
                  <Link href={`/hr/sops/${s.reference}`} className="flex items-center gap-3 px-4 py-2 hover:bg-stone-50">
                    <FileText className="h-4 w-4 text-stone-400" />
                    <span className="text-sm text-stone-900">{s.title}</span>
                    <span className="ml-auto text-xs text-stone-400">{s.code}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmActive target={toggling} onClose={() => setToggling(null)} />

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit {unit.name}</DialogTitle>
            <DialogDescription>Rename the unit, move it to another area or change its head.</DialogDescription>
          </DialogHeader>
          <UnitForm
            unit={{ reference: unit.reference, name: unit.name, area: unit.area, head: unit.head }}
            onSuccess={() => {
              setEditing(false);
              queryClient.invalidateQueries();
            }}
            onCancel={() => setEditing(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
