"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/private/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchPermissions, useFetchRoles } from "@/hooks/roles/actions";
import { deleteRole, HEAD_LEVELS, WORKSPACES, type Role } from "@/services/roles";

export default function RolesPage() {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: roles, isLoading } = useFetchRoles();
  const { data: catalogue } = useFetchPermissions();
  const [deleting, setDeleting] = useState<Role | null>(null);

  const permissionText = (role: Role) => {
    if (role.is_locked) return "Everything";
    const labels = (catalogue ?? []).filter((p) => role.permissions.includes(p.code)).map((p) => p.label);
    return labels.length ? labels.join(", ") : "Only their own SOPs";
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteRole(deleting.reference, headers);
      toast.success(`${deleting.name} deleted`);
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    } catch (error: any) {
      const detail = error?.response?.data?.detail;
      toast.error((Array.isArray(detail) ? detail[0] : detail) || "Couldn't delete the role");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles"
        description="Each role sets what people can do and what they can be made head of. Give people roles from the Employees page."
        actions={
          <Button asChild size="sm" className="bg-brand-700 text-white hover:bg-brand-800">
            <Link href="/hr/roles/new"><Plus className="h-4 w-4" /> Role</Link>
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-xs">
          <Table>
            <TableHeader className="bg-stone-50">
              <TableRow>
                <TableHead>Role</TableHead>
                <TableHead>Can do</TableHead>
                <TableHead>Can head</TableHead>
                <TableHead>Screens</TableHead>
                <TableHead className="text-right">People</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(roles ?? []).map((role) => (
                <TableRow key={role.reference}>
                  <TableCell className="min-w-48 whitespace-normal align-top">
                    <span className="flex items-center gap-1.5 font-medium text-stone-900">
                      {role.name}
                      {role.is_locked && <Lock className="h-3 w-3 text-stone-400" aria-label="Permissions are fixed" />}
                    </span>
                    <span className="block text-xs text-stone-500">{role.description}</span>
                  </TableCell>
                  <TableCell className="min-w-56 max-w-sm whitespace-normal align-top text-stone-600">{permissionText(role)}</TableCell>
                  <TableCell className="whitespace-normal align-top text-stone-600">
                    {HEAD_LEVELS.filter((l) => role.can_head.includes(l.value)).map((l) => l.label).join(", ") || "–"}
                  </TableCell>
                  <TableCell className="align-top text-stone-600">{WORKSPACES.find((w) => w.value === role.workspace)?.label}</TableCell>
                  <TableCell className="text-right align-top tabular-nums text-stone-600">{role.people_count}</TableCell>
                  <TableCell className="text-right align-top">
                    <Button asChild variant="ghost" size="sm" className="h-7 w-7 p-0">
                      <Link href={`/hr/roles/${role.reference}/edit`} aria-label={`Edit ${role.name}`}><Pencil className="h-3.5 w-3.5" /></Link>
                    </Button>
                    {!role.is_builtin && (
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-red-600" aria-label={`Delete ${role.name}`} onClick={() => setDeleting(role)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone. A role that people still have can&apos;t be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 text-white hover:bg-red-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
