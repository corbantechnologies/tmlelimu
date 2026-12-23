"use client";

import { apiActions, apiMultipartActions } from "@/tools/axios";
import { AxiosResponse } from "axios";
import { PaginatedResponse } from "./general";
import { Department } from "./departments";
import { Category } from "./categories";
import { StaffMinified } from "./accounts";
import { AssetType, SOPAsset } from "./sopassets";
import { UnitSummary } from "./organisation";

export type SOPAudience = "group" | "units" | "departments";

export interface AssetProgressEntry {
  asset_type: AssetType;
  highest_page_read: number;
  highest_second_watched: number;
  percent: number;
}

export interface SOPProgressSummary {
  status: string;
  highest_page_read: number;
  highest_second_watched?: number;
  last_asset_reference?: string | null;
  last_asset_type?: AssetType | null;
  asset_progress?: Record<string, AssetProgressEntry>;
  completion_percent?: number;
  max_scroll_percent: number;
  badge_reference?: string | null;
  badge_code?: string | null;
  certificate_reference?: string | null;
}

export interface Sops {
  id: string;
  title: string;
  description: string;
  content_text?: string;
  file: string;
  assets?: SOPAsset[];
  has_read: boolean;
  created_at: string;
  updated_at: string;
  reference: string;
  created_by: string;
  updated_by: string;
  code: string;
  max_scroll_percent: number;
  total_pages: number;
  progress: SOPProgressSummary;
  is_active: boolean;
  is_all_departments: boolean;
  audience?: SOPAudience;
  audience_label?: string;
  units?: UnitSummary[];
  departments: Department[];
  categories: Category[];
  read_by: StaffMinified[];
}

export interface SopsMinified {
  title: string;
  description: string;
  file: string;
  assets?: SOPAsset[];
  has_read: boolean;
  total_pages: number;
  read_by: StaffMinified[];
  is_active: boolean;
  is_all_departments: boolean;
  code: string;
  reference: string;
  created_at: string;
  updated_at: string;
  created_by: string;
  progress?: SOPProgressSummary;
  max_scroll_percent?: number;
}

interface createSops {
  title: string;
  description: string;
  file?: File | null;
  is_active: boolean;
  audience: SOPAudience;
  unit_refs?: string[];
  department_refs?: string[];
}

interface updateSops {
  id: string;
  title: string;
  description: string;
  file?: File | null;
  is_active: boolean;
  is_all_departments: boolean;
  department_names: string[];
}

export const getSops = async (
  headers: { headers: { Authorization: string } }
): Promise<Sops[]> => {
  const response: AxiosResponse<PaginatedResponse<Sops>> =
    await apiActions.get(`/api/v1/sops/`, headers);
  return response.data.results ?? [];
};

export const getSop = async (
  reference: string,
  headers: { headers: { Authorization: string } }
): Promise<Sops> => {
  const response: AxiosResponse<Sops> = await apiActions.get(
    `/api/v1/sops/${reference}/`,
    headers
  );
  return response.data;
};

export const createSops = async (
  formData: createSops | FormData,
  headers: { headers: { Authorization: string } }
): Promise<Sops> => {
  const response: AxiosResponse<Sops> = await apiMultipartActions.post(
    `/api/v1/sops/`,
    formData,
    headers
  );
  return response.data;
};

export const updateSops = async (
  reference: string,
  formData: updateSops | FormData,
  headers: { headers: { Authorization: string } }
): Promise<Sops> => {
  const response: AxiosResponse<Sops> = await apiMultipartActions.patch(
    `/api/v1/sops/${reference}/`,
    formData,
    headers
  );
  return response.data;
};

export const deleteSops = async (
  reference: string,
  headers: { headers: { Authorization: string } }
): Promise<void> => {
  await apiActions.delete(`/api/v1/sops/${reference}/`, headers);
};

export interface SOPFetchParams {
  search?: string;
  page?: number;
  page_size?: number;
  category?: string;
  department?: string;
}

export const getAuthSops = async (
  headers: { headers: { Authorization: string } },
  params?: SOPFetchParams
): Promise<PaginatedResponse<Sops>> => {
  const response: AxiosResponse<PaginatedResponse<Sops>> =
    await apiActions.get(`/api/v1/sops/`, {
      ...headers,
      params: params,
    });
  return response.data;
};

export const getAuthSop = async (
  reference: string,
  headers: { headers: { Authorization: string } }
): Promise<Sops> => {
  const response: AxiosResponse<Sops> = await apiActions.get(
    `/api/v1/sops/${reference}/`,
    headers
  );
  return response.data;
};


/** SOPs the signed-in user is expected to read (group, their units, their departments). */
export const getAssignedSops = async (
  headers: { headers: { Authorization: string } }
): Promise<Sops[]> => {
  const response: AxiosResponse<PaginatedResponse<Sops>> = await apiActions.get(
    `/api/v1/sops/assigned/`,
    headers
  );
  return response.data.results ?? [];
};
