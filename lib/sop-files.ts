import type { AssetType } from "@/services/sopassets";

const TYPES: Record<string, AssetType> = {
  pdf: "pdf",
  mp4: "video", webm: "video", mov: "video",
  mp3: "audio", wav: "audio", m4a: "audio", ogg: "audio", aac: "audio",
};
export const SOP_FILE_TYPES = Object.keys(TYPES).map((ext) => `.${ext}`).join(",");

export const sopFileType = (name: string): AssetType | undefined => TYPES[name.split(".").pop()!.toLowerCase()];

/**
 * A title and code from a file name:
 * "TML-GKC-001 Cash_handling.pdf" gives "Cash handling" and "TML-GKC-001".
 */
export function readFileName(name: string): { title: string; code: string } {
  const base = name.replace(/\.[^.]+$/, "").trim();
  // A code is capitals and numbers joined by dashes, ending in a number.
  const match = base.match(/^([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+)(?:[\s_]+[-–]?[\s_]*|[-–][\s_]+)(.+)$/);
  const clean = (text: string) => text.replace(/[_\s]+/g, " ").trim();
  return match ? { code: match[1], title: clean(match[2]) } : { code: "", title: clean(base) };
}
