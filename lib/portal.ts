import type { Workspace } from "@/services/roles";

/** Where an SOP opens for reading, in the part of the app this person uses. */
export const sopHref = (role: Workspace, reference: string) => `/${role}/sops/${reference}`;

/** The New SOP form, with who it is for already chosen when a place is given. */
export function newSopHref(role: Workspace, place?: { level: string; reference: string | null }) {
  const base = role === "hr" ? "/hr/sops/new" : "/manager/team-sops/new";
  return place && (place.level === "unit" || place.level === "department")
    ? `${base}?${place.level}=${place.reference}`
    : base;
}
