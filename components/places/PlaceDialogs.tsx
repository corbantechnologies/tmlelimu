"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AreaForm from "@/forms/organisation/AreaForm";
import UnitForm from "@/forms/organisation/UnitForm";

export type PlaceDialogState =
  | { kind: "area"; area?: { name: string; reference: string; head: string | null } }
  | { kind: "unit"; area?: { name: string; reference: string } }
  | null;

/** Add or edit an area, or add a unit, without leaving the page. */
export default function PlaceDialogs({ dialog, onClose }: { dialog: PlaceDialogState; onClose: () => void }) {
  const queryClient = useQueryClient();
  const done = () => {
    onClose();
    for (const key of ["organisation-tree", "areas", "units", "reports"]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  return (
    <Dialog open={dialog !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        {dialog?.kind === "area" && (
          <>
            <DialogHeader>
              <DialogTitle>{dialog.area ? `Edit ${dialog.area.name}` : "Add area"}</DialogTitle>
              <DialogDescription>An area groups units, for example Mombasa.</DialogDescription>
            </DialogHeader>
            <AreaForm area={dialog.area && { ...dialog.area, description: null }} onSuccess={done} onCancel={onClose} />
          </>
        )}
        {dialog?.kind === "unit" && (
          <>
            <DialogHeader>
              <DialogTitle>{dialog.area ? `Add a unit to ${dialog.area.name}` : "Add unit"}</DialogTitle>
              <DialogDescription>A unit is a business inside an area, for example GKC.</DialogDescription>
            </DialogHeader>
            <UnitForm defaultArea={dialog.area?.reference} onSuccess={done} onCancel={onClose} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
