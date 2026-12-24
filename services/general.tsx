import { apiActions } from "@/tools/axios";

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** Every item in a list. The API sends 100 at a time. */
export const getAllPages = async <T,>(
  path: string,
  headers: { headers: { Authorization: string } },
  params: Record<string, string> = {},
): Promise<T[]> => {
  const page = async (n: number) =>
    (await apiActions.get<PaginatedResponse<T>>(path, { ...headers, params: { ...params, page: n } })).data;
  const first = await page(1);
  const items = first.results ?? [];
  if (!first.next || items.length === 0) return items;
  const pages = Math.ceil(first.count / items.length);
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2)));
  return [...items, ...rest.flatMap((r) => r.results ?? [])];
};

export type { PaginatedResponse };
