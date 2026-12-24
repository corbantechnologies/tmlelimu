import type { PlaceKey, PlaceNode } from "@/services/reports";

export type PlaceRow = { node: PlaceNode; depth: number; path: PlaceNode[] };

/** The tree as a flat list, each row with the places above it. */
export function flattenPlaces(roots: PlaceNode[], path: PlaceNode[] = []): PlaceRow[] {
  return roots.flatMap((node) => [
    { node, depth: path.length, path },
    ...flattenPlaces(node.children, [...path, node]),
  ]);
}

export function percent(done: number, total: number) {
  return total ? Math.round((100 * done) / total) : null;
}

/** Where a place's reading progress is shown. The whole group is the overview. */
export const placeHref = (key: PlaceKey) => (key === "group" ? "/places" : `/places?at=${encodeURIComponent(key)}`);

/** Where HR manages a place. Areas have no page of their own. */
export function manageHref(place: Pick<PlaceNode, "level" | "reference" | "key">) {
  if (place.level === "unit") return `/hr/organisation/units/${place.reference}`;
  if (place.level === "department") return `/hr/departments/${place.reference}`;
  return place.level === "group" ? "/hr/organisation" : placeHref(place.key);
}
