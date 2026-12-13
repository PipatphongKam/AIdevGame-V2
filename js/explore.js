import { backend, cardFields, coverLinks, pageSize, result } from "./game-data.js";
import { populateCategories, renderCard } from "./game-ui.js";

const form = document.querySelector("#game-filters");
const status = document.querySelector("#game-status");
const grid = document.querySelector("#game-grid");
const older = document.querySelector("#older-games");
const newer = document.querySelector("#newer-games");
let page = 0;
let request = 0;

populateCategories(form.elements.category);

async function load() {
  const current = ++request;
  const fields = new FormData(form);
  status.textContent = "Loading games…";
  grid.setAttribute("aria-busy", "true");
  older.hidden = newer.hidden = true;
  try {
    const db = await backend();
    let query = db.from("game_listings").select(cardFields).eq("status", "published");
    const title = String(fields.get("title")).trim().replace(/[\\%_]/g, "\\$&");
    const tool = String(fields.get("tool")).trim();
    if (title) query = query.ilike("title", "%" + title + "%");
    if (fields.get("category")) query = query.eq("category", fields.get("category"));
    if (tool) query = query.contains("ai_tools", [tool]);
    const games = result(await query.order("published_at", { ascending: false }).order("id")
      .range(page * pageSize, (page + 1) * pageSize));
    const images = await coverLinks(db, games.slice(0, pageSize).map(game => game.cover_path));
    if (current !== request) return;
    grid.replaceChildren(...games.slice(0, pageSize).map(game => renderCard(game, images.get(game.cover_path))));
    status.textContent = games.length ? "" : "No published games match these filters.";
    newer.hidden = page === 0;
    older.hidden = games.length <= pageSize;
  } catch {
    if (current !== request) return;
    grid.replaceChildren();
    status.textContent = "Games could not be loaded. Select Search to try again.";
  } finally {
    if (current === request) grid.removeAttribute("aria-busy");
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  page = 0;
  load();
});
for (const [button, delta] of [[older, 1], [newer, -1]]) {
  button.addEventListener("click", () => {
    page += delta;
    load();
    status.focus();
  });
}
load();

