import { backend, coverLinks, coverTypes, gameFields, gameId, memberAccess, result, safeHttps } from "./game-data.js";
import { coverImage, populateCategories, showAccess } from "./game-ui.js";
import { showStatus } from "./account-ui.js";

const form = document.querySelector("#game-editor");
const status = document.querySelector("#game-status");
const operation = document.querySelector("#editor-status");
const coverSlot = document.querySelector("#cover-preview");
const buttons = [...form.querySelectorAll("button[type=submit]")];
const required = ["title", "summary", "description", "category", "game_url", "inspiration", "development", "instructions"];
const limits = {
  title: 100, summary: 240, description: 6000, inspiration: 2500,
  development: 2500, instructions: 2500, credits: 1000,
};
let game = null;

populateCategories(form.elements.category);

function fill(game) {
  for (const field of [...Object.keys(limits), "category", "game_url", "repository_url", "wiki_url"]) {
    form.elements.namedItem(field).value = game[field] ?? "";
  }
  form.elements.ai_tools.value = game.ai_tools.join(", ");
}

function values(fields) {
  const data = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = String(fields.get(key)).trim();
    if ([...value].length > max) throw new Error("Check the length of " + key.replaceAll("_", " ") + ".");
    data[key] = value || null;
  }
  if (!data.title) throw new Error("Enter a game title.");
  data.category = fields.get("category") || null;
  for (const key of ["game_url", "repository_url", "wiki_url"]) {
    const value = String(fields.get(key)).trim();
    data[key] = value ? safeHttps(value) : null;
    if (value && (!data[key] || data[key].length > 2048)) {
      throw new Error("Enter a valid HTTPS address for " + key.replaceAll("_", " ") + ".");
    }
  }
  data.ai_tools = [...new Set(String(fields.get("ai_tools")).split(",").map(tool => tool.trim()).filter(Boolean))];
  if (data.ai_tools.length > 12 || data.ai_tools.join("|").length > 600) {
    throw new Error("List up to 12 AI tools, separated by commas.");
  }
  return data;
}

async function preview(db) {
  if (!game.cover_path) return;
  const urls = await coverLinks(db, [game.cover_path]);
  coverSlot.replaceChildren(coverImage(urls.get(game.cover_path), "editor-cover"));
}

async function load() {
  const db = await backend();
  const access = await memberAccess(db);
  if (!access?.role) {
    showAccess(status, access);
    return;
  }
  const id = gameId();
  if (new URLSearchParams(location.search).has("id")) {
    const owned = id && result(await db.rpc("my_game_statistics")).some(row => row.game_id === id);
    if (owned) game = result(await db.from("game_listings").select(gameFields).eq("id", id).maybeSingle());
    if (!game || game.status === "hidden") {
      status.textContent = game ? "This game is under review and cannot be edited." : "This listing is unavailable.";
      return;
    }
    document.querySelector("h1").textContent = "Edit game";
    fill(game);
    await preview(db);
  }
  status.textContent = "";
  form.hidden = false;

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (buttons.some(button => button.disabled)) return;
    const publish = event.submitter?.value === "publish";
    if (!publish && game?.status === "published") return;
    let replacement = null;
    let attemptedSave = false;
    for (const button of buttons) button.disabled = true;
    try {
      const fields = new FormData(form);
      const data = values(fields);
      const file = fields.get("cover");
      const upload = file instanceof File && file.size > 0;
      if (upload && (!Object.hasOwn(coverTypes, file.type) || file.size > 2 * 1024 * 1024)) {
        throw new Error("Choose a JPEG, PNG or WebP cover under 2 MB.");
      }
      if (publish && (required.some(key => !data[key]) || !data.ai_tools.length || (!upload && !game?.cover_path))) {
        throw new Error("Complete the game details, instructions and AI tools, and add a cover before publishing.");
      }
      if (!game) {
        game = result(await db.from("game_listings").insert(data).select(gameFields).single());
        history.replaceState(null, "", "./publish.html?id=" + encodeURIComponent(game.id));
        document.querySelector("h1").textContent = "Edit game";
      }
      const old = game.cover_path;
      if (upload) {
        replacement = access.user.id + "/" + game.id + "/" + crypto.randomUUID() + "." + coverTypes[file.type];
        result(await db.storage.from("game-covers").upload(replacement, file, { contentType: file.type }));
      }
      attemptedSave = true;
      const next = result(await db.from("game_listings")
        .update({ ...data, cover_path: replacement ?? old, status: publish ? "published" : "draft" })
        .eq("id", game.id).eq("updated_at", game.updated_at).select(gameFields).maybeSingle());
      if (!next) throw new Error("This listing changed since you opened it. Reload before trying again.");
      game = next;
      replacement = null;
      if (old && old !== game.cover_path) await db.storage.from("game-covers").remove([old]).catch(() => {});
      form.elements.cover.value = "";
      await preview(db);
      showStatus(operation, publish ? "Game published." : "Draft saved.", { focus: true });
    } catch (error) {
      if (replacement) await db.storage.from("game-covers").remove([replacement]).catch(() => {});
      showStatus(operation, error instanceof Error && !attemptedSave ? error.message :
        error instanceof Error && error.message.startsWith("This listing changed") ? error.message :
          "Could not finish saving. Reload to check the current listing, then try again.", { error: true, focus: true });
    } finally {
      for (const button of buttons) button.disabled = false;
      form.querySelector('[value="draft"]').hidden = game?.status === "published";
    }
  });
  form.querySelector('[value="draft"]').hidden = game?.status === "published";
}

load().catch(() => { status.textContent = "The game editor could not be opened. Reload to try again."; });

