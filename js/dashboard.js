import { backend, editorUrl, listingUrl, memberAccess, result } from "./game-data.js";
import { element, link, showAccess } from "./game-ui.js";
import { bindForm, showStatus } from "./account-ui.js";

const status = document.querySelector("#game-status");
const panel = document.querySelector("#creator-panel");
const list = document.querySelector("#my-games");
const feedback = document.querySelector("#feedback-form");
const feedbackStatus = document.querySelector("#feedback-status");

const statusLabels = {
  published: "Published",
  draft: "Draft",
  archived: "Archived",
  hidden: "Hidden",
};

function renderGame(db, game, stats, refresh) {
  const row = element("li", undefined, "management-row");
  const copy = element("div");
  const heading = element("div", undefined, "row-title-line");
  const badge = element("span", statusLabels[game.status] ?? game.status, "status-badge");
  badge.dataset.status = game.status;
  heading.append(element("h3", game.title), badge);
  const meta = element("div", undefined, "row-meta");
  const views = element("span", undefined, "row-stat");
  views.append(element("strong", Number(stats.views).toLocaleString()), " views");
  const plays = element("span", undefined, "row-stat");
  plays.append(element("strong", Number(stats.plays).toLocaleString()), " play clicks");
  meta.append(views, plays);
  copy.append(heading, meta);
  const actions = element("div", undefined, "inline-actions");
  if (game.status !== "hidden") actions.append(link("Edit", editorUrl(game.id)));
  if (game.status === "published") actions.append(link("View public page", listingUrl(game.id)));
  if (["published","draft"].includes(game.status)) {
    const archive = element("button", "Archive", "button button--outline");
    archive.type = "button";
    archive.addEventListener("click", async () => {
      if (!window.confirm("Archive this listing? You can publish it again from your dashboard.")) return;
      archive.disabled = true;
      try {
        const archived = result(await db.from("game_listings").update({status: "archived"})
          .eq("id", game.id).eq("updated_at", game.updated_at).select("id").maybeSingle());
        if (!archived) throw new Error("Listing changed");
        await refresh();
        showStatus(status, "Game archived.", { focus: true });
      } catch {
        showStatus(status, "Unable to archive. Refresh the list and try again.", { error: true, focus: true });
      } finally {
        archive.disabled = false;
      }
    });
    actions.append(archive);
  }
  row.append(copy, actions);
  return row;
}

async function load() {
  const db = await backend();
  const access = await memberAccess(db);
  if (!access?.role) {
    showAccess(status, access);
    return;
  }
  async function refresh() {
    const stats = new Map(result(await db.rpc("my_game_statistics")).map(row => [row.game_id, row]));
    const games = stats.size ? result(await db.from("game_listings")
      .select("id,title,status,updated_at").in("id", [...stats.keys()]).order("updated_at",{ascending:false})) : [];
    list.replaceChildren(...games.map(game => renderGame(db, game, stats.get(game.id), refresh)));
    document.querySelector("#no-games").hidden = games.length > 0;
  }
  await refresh();
  status.textContent = "";
  panel.hidden = false;
  document.querySelector("#admin-link").hidden = access.role !== "admin";
  bindForm(feedback, feedbackStatus, async fields => {
    const message = String(fields.get("message")).trim();
    if (!message) {
      showStatus(feedbackStatus, "Enter your feedback.", { error: true });
      return;
    }
    result(await db.rpc("submit_beta_feedback", { body: message }));
    feedback.reset();
    showStatus(feedbackStatus, "Feedback sent.", { focus: true });
  });
}

load().catch(() => { status.textContent = "Your dashboard could not be loaded. Reload to try again."; });

