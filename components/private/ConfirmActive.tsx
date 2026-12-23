"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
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

export interface ActiveTarget {
  name: string;
  isActive: boolean;
  /** What happens if they go ahead. */
  description: string;
  save: (isActive: boolean) => Promise<unknown>;
}

/** Asks before deactivating or reactivating something, then saves it. */
export default function ConfirmActive({ target, onClose }: { target: ActiveTarget | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const verb = target?.isActive ? "Deactivate" : "Reactivate";

  const confirm = async () => {
    if (!target) return;
    setSaving(true);
    try {
      await target.save(!target.isActive);
      toast.success(`${target.name} ${target.isActive ? "deactivated" : "reactivated"}`);
      queryClient.invalidateQueries();
    } catch (error: any) {
      const detail = error?.response?.data?.detail;
      toast.error((Array.isArray(detail) ? detail[0] : detail) || `Couldn't ${verb.toLowerCase()} ${target.name}`);
    } finally {
      setSaving(false);
      onClose();
    }
  };

  return (
    <AlertDialog open={!!target} onOpenChange={(open) => !open && !saving && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{verb} {target?.name}?</AlertDialogTitle>
          <AlertDialogDescription>{target?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              confirm();
            }}
            disabled={saving}
            className={target?.isActive ? "bg-red-600 text-white hover:bg-red-700" : "bg-brand-700 text-white hover:bg-brand-800"}
          >
            {saving ? "Saving..." : verb}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
