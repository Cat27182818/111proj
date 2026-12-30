"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchProfile } from "./api";
import { FALLBACK_PROFILE } from "./fallback";

export const profileKeys = {
  all: ["profile"] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: profileKeys.all,
    queryFn: fetchProfile,
    placeholderData: FALLBACK_PROFILE,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
