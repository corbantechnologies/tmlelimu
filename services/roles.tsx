"use client";

import { apiActions } from "@/tools/axios";
import { AxiosResponse } from "axios";
import { PaginatedResponse } from "./general";

type Headers = { headers: { Authorization: string } };

export type HeadLevel = "area" | "unit" | "department";
export type Workspace = "hr" | "manager" | "employee";

/** What the signed-in user may do. Codes match accounts/access.py in the API. */
export interface Access {
  roles: { name: string; reference: string }[];
  permissions: string[];
  workspace: Workspace;
}

export interface Role {
  name: string;
  description: string;
  permissions: string[];
  can_head: HeadLevel[];
  workspace: Workspace;
  is_builtin: boolean;
  is_locked: boolean;
  people_count: number;
  reference: string;
}

export type RoleInput = Pick<Role, "name" | "description" | "permissions" | "can_head" | "workspace">;

export interface Permission {
  code: string;
  group: string;
  label: string;
  description: string;
}

export const HEAD_LEVELS: { value: HeadLevel; label: string }[] = [
  { value: "area", label: "Areas" },
  { value: "unit", label: "Units" },
  { value: "department", label: "Departments" },
];

export const WORKSPACES: { value: Workspace; label: string; description: string }[] = [
  { value: "hr", label: "HR", description: "People, organisation, SOPs and roles" },
  { value: "manager", label: "Manager", description: "Their departments' team and SOPs" },
  { value: "employee", label: "Staff", description: "The SOPs assigned to them" },
];

export const getMyAccess = async (headers: Headers): Promise<Access> => {
  const response: AxiosResponse<Access> = await apiActions.get(`/api/v1/roles/me/`, headers);
  return response.data;
};

export const getRoles = async (headers: Headers): Promise<Role[]> => {
  const response: AxiosResponse<PaginatedResponse<Role>> = await apiActions.get(`/api/v1/roles/`, headers);
  return response.data.results ?? [];
};

export const getRole = async (reference: string, headers: Headers): Promise<Role> => {
  const response: AxiosResponse<Role> = await apiActions.get(`/api/v1/roles/${reference}/`, headers);
  return response.data;
};

export const getPermissions = async (headers: Headers): Promise<Permission[]> => {
  const response: AxiosResponse<Permission[]> = await apiActions.get(`/api/v1/roles/permissions/`, headers);
  return response.data;
};

export const createRole = async (data: RoleInput, headers: Headers): Promise<Role> => {
  const response: AxiosResponse<Role> = await apiActions.post(`/api/v1/roles/`, data, headers);
  return response.data;
};

export const updateRole = async (reference: string, data: Partial<RoleInput>, headers: Headers): Promise<Role> => {
  const response: AxiosResponse<Role> = await apiActions.patch(`/api/v1/roles/${reference}/`, data, headers);
  return response.data;
};

export const deleteRole = async (reference: string, headers: Headers): Promise<void> => {
  await apiActions.delete(`/api/v1/roles/${reference}/`, headers);
};
