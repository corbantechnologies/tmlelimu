"use client";

import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { PlaceDetail } from "@/services/reports";
import { RemindButton } from "./parts";

/** One person's reading in a place: what they have read and what is left. */
export default function PersonDialog({
  place,
  reference,
  onClose,
}: {
  place: PlaceDetail;
  reference: string;
  onClose: () => void;
}) {
  const person = place.people.find((p) => p.reference === reference);
  if (!person) return null;
  const sops = place.sops.filter((s) => person.left.includes(s.reference) || person.read.includes(s.reference));
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader className="gap-1 text-left">
          <DialogTitle className="leading-tight">{person.name}</DialogTitle>
          <DialogDescription className="break-words">
            {person.email}
            <br />
            {person.departments || "No department"}. {person.done} of {person.total} SOPs read.
          </DialogDescription>
        </DialogHeader>
        <ul className="border-t border-stone-300">
          {sops.map((sop) => (
            <li key={sop.reference} className="flex items-center justify-between gap-3 border-b border-stone-200 py-2 text-sm">
              <span className="min-w-0 break-words text-stone-900">{sop.title}</span>
              {person.read.includes(sop.reference) ? (
                <span className="flex shrink-0 items-center gap-1 text-brand-700">
                  <Check className="h-4 w-4" aria-hidden /> Read
                </span>
              ) : (
                <span className="shrink-0 font-medium text-orange-800">Not yet</span>
              )}
            </li>
          ))}
        </ul>
        {place.can_remind.includes(reference) ? (
          <div>
            <RemindButton place={place.key} person={reference} count={1} label={`Remind ${person.name}`} main />
          </div>
        ) : (
          place.reminded.includes(reference) && <p className="text-sm text-stone-600">Reminded in the last day.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
