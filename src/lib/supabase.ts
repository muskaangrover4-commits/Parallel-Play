"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!browserClient) {
    browserClient = createBrowserClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return browserClient;
}

export const STORAGE_BUCKETS = {
  photo: "parallel-play-photos",
  voice: "parallel-play-voice",
} as const;

export function getStorageBucket(kind: "photo" | "voice") {
  return STORAGE_BUCKETS[kind];
}

export function getPublicStorageUrl(
  client: SupabaseClient,
  kind: "photo" | "voice",
  path: string,
) {
  return client.storage.from(getStorageBucket(kind)).getPublicUrl(path).data.publicUrl;
}
