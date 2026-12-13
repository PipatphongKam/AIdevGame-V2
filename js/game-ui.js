import { categories, listingUrl, safeHttps } from "./game-data.js";

export function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function link(text, url, external = false) {
  const anchor = element("a", text, "text-link");
  if (external) {
    const href = safeHttps(url);
    if (!href) return null;
    anchor.href = href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  } else {
    anchor.href = url;
  }
  return anchor;
}

export function populateCategories(select) {
  for (const category of categories) {
    const option = element("option", category);
    option.value = category;
    select.append(option);
  }
}

export function coverImage(url, className) {
  if (!url) return element("div", "Cover unavailable", className + " cover-placeholder");
  const image = element("img", undefined, className);
  image.src = url;
  image.alt = "";
  image.width = 960;
  image.height = 540;
  image.addEventListener("error", () => image.replaceWith(coverImage(null, className)), { once: true });
  return image;
}

export function renderCard(game, url) {
  const card = element("article", undefined, "game-card");
  const image = coverImage(url, "game-card-cover");
  if (image instanceof HTMLImageElement) image.loading = "lazy";
  const content = element("div", undefined, "game-card-body");
  const title = element("h2");
  title.append(link(game.title, listingUrl(game.id)));
  const summary = element("p", game.summary, "game-card-summary");
  const meta = element("div", undefined, "game-card-meta");
  if (game.category) meta.append(element("span", game.category, "meta-chip game-category"));
  if (game.ai_tools.length) meta.append(element("span", game.ai_tools.join(", "), "supporting-copy"));
  content.append(title, summary, meta);
  card.append(image, content);
  return card;
}

export function showAccess(status, access, adminOnly = false) {
  const message = !access
    ? "Sign in with your Closed Beta account."
    : adminOnly
      ? "Only project administrators can open this page."
      : "This feature is available after your Closed Beta account is approved.";
  status.replaceChildren(message);
  if (!access || !adminOnly) {
    status.append(" ", link(!access ? "Sign in" : "Account status", !access ? "./login.html" : "./account.html"));
  }
}

