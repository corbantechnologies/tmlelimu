"use client";

import { apiActions } from "@/tools/axios";
import { AxiosResponse } from "axios";
import { PaginatedResponse } from "./general";

type Headers = { headers: { Authorization: string } };

export interface UnitSummary {
  name: string;
  reference: string;
  area: { name: string; reference: string };
}

export interface Area {
  id: string;
  name: string;
  description: string | null;
  head: string | null;
  is_active: boolean;
  code: string;
  reference: string;
  units: { name: string; reference: string; head: string | null; department_count: number }[];
  created_at: string;
  updated_at: string;
}

export interface Unit {
  id: string;
  name: string;
  area: string;
  area_name: string;
  description: string | null;
  head: string | null;
  is_active: boolean;
  code: string;
  reference: string;
  departments: {
    name: string;
    reference: string;
    head: string | null;
    staff_count: number;
    is_active: boolean;
  }[];
  staff_count: number;
  sops: { title: string; reference: string; code: string }[];
  created_at: string;
  updated_at: string;
}

export interface OrgTreeDepartment {
  name: string;
  reference: string;
  head: string | null;
  staff_count: number;
}

export interface OrgTreeUnit {
  name: string;
  reference: string;
  head: string | null;
  departments: OrgTreeDepartment[];
}

export interface OrgTreeArea {
  name: string;
  reference: string;
  head: string | null;
  units: OrgTreeUnit[];
}

export interface AreaInput {
  name?: string;
  description?: string;
  head?: string | null;
}

export interface UnitInput {
  name?: string;
  area?: string;
  description?: string;
  head?: string | null;
}

export const getOrganisationTree = async (headers: Headers): Promise<OrgTreeArea[]> => {
  const response: AxiosResponse<OrgTreeArea[]> = await apiActions.get(`/api/v1/areas/tree/`, headers);
  return response.data;
};

export const getAreas = async (headers: Headers): Promise<Area[]> => {
  const response: AxiosResponse<PaginatedResponse<Area>> = await apiActions.get(`/api/v1/areas/`, headers);
  return response.data.results ?? [];
};

export const createArea = async (data: AreaInput, headers: Headers): Promise<Area> => {
  const response: AxiosResponse<Area> = await apiActions.post(`/api/v1/areas/`, data, headers);
  return response.data;
};

export const updateArea = async (reference: string, data: AreaInput, headers: Headers): Promise<Area> => {
  const response: AxiosResponse<Area> = await apiActions.patch(`/api/v1/areas/${reference}/`, data, headers);
  return response.data;
};

export const deleteArea = async (reference: string, headers: Headers): Promise<void> => {
  await apiActions.delete(`/api/v1/areas/${reference}/`, headers);
};

export const getUnits = async (headers: Headers, area?: string): Promise<Unit[]> => {
  const query = area ? `?area=${encodeURIComponent(area)}` : "";
  const response: AxiosResponse<PaginatedResponse<Unit>> = await apiActions.get(`/api/v1/units/${query}`, headers);
  return response.data.results ?? [];
};

export const getUnit = async (reference: string, headers: Headers): Promise<Unit> => {
  const response: AxiosResponse<Unit> = await apiActions.get(`/api/v1/units/${reference}/`, headers);
  return response.data;
};

export const createUnit = async (data: UnitInput, headers: Headers): Promise<Unit> => {
  const response: AxiosResponse<Unit> = await apiActions.post(`/api/v1/units/`, data, headers);
  return response.data;
};

export const updateUnit = async (reference: string, data: UnitInput, headers: Headers): Promise<Unit> => {
  const response: AxiosResponse<Unit> = await apiActions.patch(`/api/v1/units/${reference}/`, data, headers);
  return response.data;
};

export const deleteUnit = async (reference: string, headers: Headers): Promise<void> => {
  await apiActions.delete(`/api/v1/units/${reference}/`, headers);
};
