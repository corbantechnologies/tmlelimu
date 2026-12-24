"use client";

import { apiActions, apiMultipartActions } from "@/tools/axios";
import { saveFile } from "./reports";

type Headers = { headers: { Authorization: string } };

/** What one row of an uploaded spreadsheet does. */
export interface ImportRow {
  row: number;
  /** new: creates a person. update: changes someone. places: only creates places. same: nothing to do. */
  status: "new" | "update" | "places" | "same" | "problem";
  name: string;
  email: string;
  payroll_no: string;
  area: string;
  unit: string;
  department: string;
  role: string;
  head_of: string;
  changes: string[];
  notes: string[];
  problems: string[];
}

export interface ImportResult {
  saved: boolean;
  new_people: number;
  updated_people: number;
  problems: number;
  unchanged: number;
  new_places: { level: "area" | "unit" | "department"; name: string; path: string }[];
  rows: ImportRow[];
}

const upload = async (file: File, headers: Headers, fields: Record<string, string> = {}): Promise<ImportResult> => {
  const form = new FormData();
  form.append("file", file);
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  return (await apiMultipartActions.post(`/api/v1/bulk/import/`, form, headers)).data;
};

/** Works out what the spreadsheet would change. Saves nothing. */
export const previewImport = (file: File, headers: Headers) => upload(file, headers);

/** Saves the good rows and leaves out the ones with problems. */
export const saveImport = (file: File, sendEmails: boolean, headers: Headers) =>
  upload(file, headers, { save: "true", send_emails: String(sendEmails) });

export const downloadImportTemplate = async (headers: Headers) => {
  const { data } = await apiActions.get<Blob>(`/api/v1/bulk/import/template/`, { ...headers, responseType: "blob" });
  saveFile(data, "Elimu people and places.xlsx");
};

export type PeopleAction =
  | "add_role"
  | "remove_role"
  | "replace_roles"
  | "add_to_department"
  | "move_to_department"
  | "remove_from_department"
  | "deactivate"
  | "reactivate"
  | "invite";

export interface PeopleActionResult {
  done: number;
  skipped: { name: string; email: string; reason: string }[];
}

export const changePeople = async (
  body: { action: PeopleAction; people: string[]; role?: string; department?: string },
  headers: Headers,
): Promise<PeopleActionResult> => (await apiActions.post(`/api/v1/bulk/people/`, body, headers)).data;
