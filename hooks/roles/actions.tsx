"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyAccess, getPermissions, getRole, getRoles } from "@/services/roles";
import useAxiosAuth from "../authentication/useAxiosAuth";

/** The signed-in user's current access. Role changes show up without signing in again. */
export function useMyAccess() {
  const headers = useAxiosAuth();
  return useQuery({
    // Keyed by token, so a second user on the same browser never sees the first one's access.
    queryKey: ["my-access", headers?.headers?.Authorization],
    queryFn: () => getMyAccess(headers),
    enabled: !!headers,
    staleTime: 60_000,
  });
}

export function useFetchRoles() {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["roles"],
    queryFn: () => getRoles(headers),
    enabled: !!headers,
  });
}

export function useFetchRole(reference: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["role", reference],
    queryFn: () => getRole(reference, headers),
    enabled: !!headers && !!reference,
  });
}

export function useFetchPermissions() {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["role-permissions"],
    queryFn: () => getPermissions(headers),
    enabled: !!headers,
    staleTime: Infinity,
  });
}
