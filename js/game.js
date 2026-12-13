import { backend, coverLinks, gameFields, gameId, memberAccess, result } from "./game-data.js";
import { coverImage, element, link } from "./game-ui.js";
import { bindForm, showStatus } from "./account-ui.js";

const status = document.querySelector("#game-status");
const article = document.querySelector("#game-detail");
const report = document.querySelector("#report-panel");
const reportForm = document.querySelector("#report-form");
const reportStatus = document.querySelector("#report-status");

async function load() {
  const id = gameId();
  if (!id) {
    status.textContent = "This game link is invalid.";
    return;
  }
  const db = await backend();
  const game = result(await db.from("game_listings").select(gameFields).eq("id", id)
    .eq("status", "published").maybeSingle());
  if (!game) {
    status.textContent = "This game is currently unavailable.";
    return;
  }
  document.title = game.title + " | AIdevGame";
  article.querySelector("h1").textContent = game.title;
  article.querySelector(".game-category").textContent = game.category;
  article.querySelector(".game-summary").textContent = game.summary;
  const images = await coverLinks(db, [game.cover_path]);
  article.querySelector("#cover-slot").append(coverImage(images.get(game.cover_path), "game-detail-cover"));
  const play = link("Play game", game.game_url, true);
  if (play) {
    play.className = "button button--primary";
    play.addEventListener("click", () => { void db.rpc("record_game_event", { target: id, event: "play" }).then(() => {}, () => {}); });
    article.querySelector("#play-slot").append(play);
  }
  for (const [label, value] of [
    ["About this game", game.description], ["How to play", game.instructions],
    ["Inspiration", game.inspiration], ["Development process", game.development],
    ["AI tools", game.ai_tools.join(", ")], ["Credits", game.credits],
  ]) {
    if (!value) continue;
    const section = element("section");
    section.append(element("h2", label), element("p", value, "game-prose"));
    article.querySelector("#detail-sections").append(section);
  }
  for (const [label, url] of [["Source repository", game.repository_url], ["Wiki or documentation", game.wiki_url]]) {
    const resource = link(label, url, true);
    if (resource) article.querySelector("#resource-links").append(resource);
  }
  article.hidden = false;
  status.textContent = "";
  void db.rpc("record_game_event", { target: id, event: "view" }).then(() => {}, () => {});

  const access = await memberAccess(db).catch(() => null);
  if (!access?.role) return;
  report.hidden = false;
  bindForm(reportForm, reportStatus, async fields => {
    const message = String(fields.get("message")).trim();
    if (!message) {
      showStatus(reportStatus, "Enter a reason for the report.", { error: true });
      return;
    }
    result(await db.rpc("report_game", { target: id, body: message }));
    reportForm.reset();
    showStatus(reportStatus, "Report sent.", { focus: true });
  });
}

load().catch(() => { status.textContent = "The game could not be loaded. Reload to try again."; });

