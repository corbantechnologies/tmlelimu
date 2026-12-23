"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "../authentication/useAxiosAuth";
import { getJoiners, getPlace, getPlaces, getProblems, getUnread, type PlaceKey } from "@/services/reports";

// Every key starts with "reports", so one invalidation refreshes all figures.

/** The places the signed-in person sees figures for. Empty for most staff. */
export function usePlaces() {
  const headers = useAxiosAuth();
  return useQuery({
    // Keyed by token, so a second user on the same browser never sees the first one's places.
    queryKey: ["reports", "places", headers?.headers?.Authorization],
    queryFn: () => getPlaces(headers),
    enabled: !!headers,
    staleTime: 60_000,
  });
}

export function usePlace(place?: PlaceKey) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["reports", "place", place],
    queryFn: () => getPlace(headers, place!),
    enabled: !!headers && !!place,
  });
}

export function useUnread(place?: PlaceKey, sop?: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["reports", "unread", place, sop],
    queryFn: () => getUnread(headers, place!, sop!),
    enabled: !!headers && !!place && !!sop,
  });
}

export function useJoiners(place?: PlaceKey) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["reports", "joiners", place],
    queryFn: () => getJoiners(headers, place!),
    enabled: !!headers && !!place,
  });
}

export function useProblems(place?: PlaceKey) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["reports", "problems", place],
    queryFn: () => getProblems(headers, place!),
    enabled: !!headers && !!place,
  });
}
