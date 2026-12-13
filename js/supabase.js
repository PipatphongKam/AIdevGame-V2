import { supabaseConfig } from "./public-config.js";

export async function connectSupabase() {
  if (!supabaseConfig.enabled) return null;

  const { createClient } = await import("./vendor/supabase-js.mjs");
  return createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    auth: {
      flowType: "pkce",
      detectSessionInUrl: false,
      storageKey: "aidevgame-v2-auth",
    },
  });
}
