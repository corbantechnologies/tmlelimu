"use client";

import { apiActions } from "@/tools/axios";

type Headers = { headers: { Authorization: string } };

/** A place in the API: "group", "area:REF", "unit:REF" or "department:REF". */
export type PlaceKey = string;
export type PlaceLevel = "group" | "area" | "unit" | "department";

export interface Person {
  name: string;
  email: string;
  reference: string;
}

export interface PlaceFigures {
  level: PlaceLevel;
  key: PlaceKey;
  name: string;
  reference: string | null;
  head: Person | null;
  staff: number;
  /** One reading is one person and one SOP they should read. */
  total: number;
  done: number;
  finished: number;
  not_started: number;
}

export interface PlaceNode extends PlaceFigures {
  children: PlaceNode[];
}

export interface PlaceSop {
  title: string;
  reference: string;
  code: string;
  audience: string;
  types: string[];
  staff: number;
  done: number;
  reading: number;
  not_started: number;
}

export interface PlacePerson extends Person {
  departments: string;
  /** SOP references. */
  read: string[];
  left: string[];
  done: number;
  total: number;
}

/** People references: who can be reminded now, and who was in the last day. */
interface Remindable {
  can_remind: string[];
  reminded: string[];
}

export interface PlaceDetail extends PlaceFigures, Remindable {
  sops: PlaceSop[];
  people: PlacePerson[];
}

export interface UnreadReport extends Remindable {
  sop: { title: string; reference: string; code: string };
  staff: number;
  rows: (Person & { departments: string; progress: string; last_opened: string | null })[];
}

export type JoinerRow = Person & { departments: string; joined: string; done: number; total: number };

export interface ProblemRow {
  title: string;
  reference: string;
  code: string;
  problem: string;
  updated_at: string;
}

export type ReportPath = "places" | "place" | "unread" | "joiners" | "problems";
export type ReportParams = { place?: PlaceKey; sop?: string; table?: "people" };

const get = async <T,>(path: ReportPath, headers: Headers, params?: ReportParams): Promise<T> =>
  (await apiActions.get<T>(`/api/v1/reports/${path}/`, { ...headers, params })).data;

export const getPlaces = (headers: Headers) => get<PlaceNode[]>("places", headers);
export const getPlace = (headers: Headers, place: PlaceKey) => get<PlaceDetail>("place", headers, { place });
export const getUnread = (headers: Headers, place: PlaceKey, sop: string) =>
  get<UnreadReport>("unread", headers, { place, sop });
export const getJoiners = (headers: Headers, place: PlaceKey) => get<JoinerRow[]>("joiners", headers, { place });
export const getProblems = (headers: Headers, place: PlaceKey) => get<ProblemRow[]>("problems", headers, { place });

export const saveFile = (data: Blob, filename: string) => {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Saves a report to the person's device as an Excel file. */
export const downloadReport = async (path: ReportPath, filename: string, headers: Headers, params?: ReportParams) => {
  const { data } = await apiActions.get<Blob>(`/api/v1/reports/${path}/`, {
    ...headers,
    params: { ...params, download: 1 },
    responseType: "blob",
  });
  saveFile(data, `${filename}.xlsx`);
};

/** Emails people the SOPs they have left. Leave out `sop` and `person` to remind everyone in the place. */
export const sendReminders = async (
  headers: Headers,
  body: { place: PlaceKey; sop?: string; person?: string },
): Promise<{ reminded: Person[]; skipped: Person[] }> =>
  (await apiActions.post(`/api/v1/reports/remind/`, body, headers)).data;
