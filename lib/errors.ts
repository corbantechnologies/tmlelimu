/** The first message in an API error, or the fallback when there is none. */
export function errorMessage(error: unknown, fallback: string): string {
  let detail = (error as { response?: { data?: unknown } })?.response?.data;
  while (detail && typeof detail === "object") detail = Object.values(detail)[0];
  // A crash or a proxy answers with a page, not a message.
  return typeof detail === "string" && detail && !detail.trimStart().startsWith("<") ? detail : fallback;
}
