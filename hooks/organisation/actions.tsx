"use client";

import { useQuery } from "@tanstack/react-query";
import { getAreas, getOrganisationTree, getUnit, getUnits } from "@/services/organisation";
import useAxiosAuth from "../authentication/useAxiosAuth";

export function useFetchOrganisationTree() {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["organisation-tree"],
    queryFn: () => getOrganisationTree(headers),
    enabled: !!headers,
  });
}

export function useFetchAreas() {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["areas"],
    queryFn: () => getAreas(headers),
    enabled: !!headers,
  });
}

export function useFetchUnits(area?: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["units", area ?? "all"],
    queryFn: () => getUnits(headers, area),
    enabled: !!headers,
  });
}

export function useFetchUnit(reference: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["unit", reference],
    queryFn: () => getUnit(reference, headers),
    enabled: !!headers && !!reference,
  });
}
