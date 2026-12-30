import { apiFetch } from "@/lib/api";

import { normalizeProfile } from "./mapper";
import type { Profile } from "./types";

export async function fetchProfile(): Promise<Profile> {
  const data = await apiFetch<unknown>("/api/v1/profile", { timeoutMs: 6_000 });
  return normalizeProfile(data);
}
