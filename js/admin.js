import { backend, listingUrl, memberAccess, result } from "./game-data.js";
import { element, link, showAccess } from "./game-ui.js";
import { bindForm, showStatus } from "./account-ui.js";

const status = document.querySelector("#game-status");
const panel = document.querySelector("#admin-panel");
const accessForm = document.querySelector("#approval-form");
const accessStatus = document.querySelector("#approval-status");

function action(parent, caption, perform, refresh) {
  const button = element("button", caption, "button button--outline");
  button.type = "button";
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (!result(await perform())) throw new Error("Item is no longer available");
      await refresh();
      showStatus(status, "Change saved.", { focus: true });
    } catch {
      showStatus(status, "Change could not be saved. Reload and try again.", { error: true, focus: true });
    } finally {
      button.disabled = false;
    }
  });
  parent.append(button);
}

async function load() {
  const db = await backend();
  const access = await memberAccess(db);
  if (access?.role !== "admin") {
    showAccess(status, access, true);
    return;
  }
  async function refresh() {
    const [statistics, inbox, games] = (await Promise.all([
      db.rpc("admin_platform_statistics"),
      db.rpc("admin_beta_inbox"),
      db.from("game_listings").select("id,title,status").in("status", ["published","hidden"]).order("title"),
    ])).map(result);
    const [totals] = statistics;
    const metrics = document.querySelector("#platform-statistics");
    metrics.replaceChildren();
    for (const [key,label] of [
      ["registered_account_count","Registered accounts"],["approved_account_count","Approved accounts"],
      ["published_game_count","Published games"],["game_views","Game detail views"],["play_clicks","Play clicks"],
    ]) {
      const item = element("div");
      item.append(element("dt", label), element("dd", Number(totals[key]).toLocaleString()));
      metrics.append(item);
    }

    const moderation = document.querySelector("#moderation-list");
    moderation.replaceChildren();
    for (const game of games) {
      const row = element("li", undefined, "management-row");
      const info = element("div");
      const heading = element("div", undefined, "row-title-line");
      const name = game.status === "published" ? link(game.title, listingUrl(game.id)) : element("span", game.title);
      const badge = element("span", game.status === "published" ? "Published" : "Hidden", "status-badge");
      badge.dataset.status = game.status;
      heading.append(name, badge);
      info.append(heading);
      row.append(info);
      const hide = game.status === "published";
      action(row, hide ? "Hide game" : "Restore game", () => db.rpc("moderate_game", {target: game.id, hide}), refresh);
      moderation.append(row);
    }
    document.querySelector("#no-moderation").hidden = games.length > 0;
    const items = document.querySelector("#beta-inbox");
    items.replaceChildren();
    for (const item of inbox) {
      const row = element("li", undefined, "management-row management-row--inbox");
      const content = element("div");
      const date = new Date(item.created_at).toLocaleDateString();
      const heading = element("div", undefined, "row-title-line");
      const isReport = item.kind === "report";
      const badge = element("span", isReport ? "Report" : "Feedback", "status-badge");
      badge.dataset.status = isReport ? "report" : "feedback";
      heading.append(element("h3", isReport ? "Game report" : "Beta feedback"), badge, element("span", date, "supporting-copy"));
      content.append(heading, element("p", item.message, "game-prose"));
      if (item.game_id) {
        const game = games.find(entry => entry.id === item.game_id);
        content.append(game?.status === "published" ? link(game.title, listingUrl(game.id)) :
          element("p", game?.title ?? "Game unavailable", "supporting-copy"));
      }
      row.append(content);
      action(row, "Mark reviewed", () => db.rpc("resolve_beta_item", {item_kind: item.kind, item_id:item.id}), refresh);
      items.append(row);
    }
    document.querySelector("#no-inbox").hidden = inbox.length > 0;
  }

  await refresh();
  status.textContent = "";
  panel.hidden = false;
  bindForm(accessForm, accessStatus, async fields => {
    const id = String(fields.get("member")).trim();
    if (!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id)) {
      showStatus(accessStatus, "Enter a valid user ID from Supabase Authentication.", { error: true });
      return;
    }
    const approve = fields.get("operation") === "approve";
    if (!window.confirm(approve ? "Approve this verified member for Closed Beta?" : "Revoke Closed Beta access for this member?")) return;
    const changed = result(await db.rpc("set_member_beta_access", { target: id, approve }));
    if (changed) await refresh();
    showStatus(accessStatus, changed ? (approve ? "Access approved." : "Access revoked.") :
      "No eligible account matched that change.", { error: !changed, focus: true });
  });
}

load().catch(() => { status.textContent = "The admin dashboard could not be opened. Reload to try again."; });

