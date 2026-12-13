import { connectSupabase } from "./supabase.js";

export const gameFields = "id,status,title,summary,description,category,cover_path,game_url,inspiration,development,instructions,ai_tools,repository_url,wiki_url,credits,published_at,updated_at";
export const cardFields = "id,status,title,summary,category,cover_path,ai_tools,published_at";
export const categories = ["Arcade", "Puzzle", "Adventure", "Strategy", "Simulation", "Other"];
export const coverTypes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const pageSize = 24;

export async function backend() {
  const db = await connectSupabase();
  if (!db) throw new Error("Game services are temporarily unavailable.");
  return db;
}

export function result(response) {
  if (response.error) throw response.error;
  return response.data;
}

export function gameId() {
  const id = new URLSearchParams(location.search).get("id");
  return id && /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id) ? id : null;
}

export function safeHttps(value) {
  if (typeof value !== "string" || !/^https:\/\/[^\s\\]+$/i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export async function memberAccess(db) {
  const session = result(await db.auth.getSession());
  if (!session.session) return null;
  const { user } = result(await db.auth.getUser());
  const state = result(await db.rpc("current_beta_status"));
  const role = state === "approved" ? result(await db.rpc("current_account_role")) : null;
  return { user, state, role };
}

export async function coverLinks(db, paths) {
  const files = [...new Set(paths.filter(Boolean))];
  if (files.length === 0) return new Map();
  const signed = await db.storage.from("game-covers").createSignedUrls(files, 120);
  return new Map((signed.data ?? []).filter(file => !file.error && safeHttps(file.signedUrl))
    .map(file => [file.path, file.signedUrl]));
}

export function listingUrl(id) {
  return "./game.html?id=" + encodeURIComponent(id);
}

export function editorUrl(id) {
  return "./publish.html?id=" + encodeURIComponent(id);
}

