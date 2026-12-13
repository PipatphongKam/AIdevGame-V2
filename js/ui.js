export function initNavigation() {
  const nav = document.querySelector("#site-nav");
  const toggle = document.querySelector(".menu-toggle");
  const desktop = matchMedia("(min-width: 48rem)");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
  }

  function menuIsOpen() {
    return toggle.getAttribute("aria-expanded") === "true";
  }

  function syncMenu() {
    const focus = document.activeElement;
    setMenu(false);

    if (desktop.matches && focus === toggle) {
      nav.querySelector("a").focus();
    } else if (!desktop.matches && nav.contains(focus)) {
      toggle.focus();
    }
  }

  toggle.addEventListener("click", () => setMenu(!menuIsOpen()));

  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || desktop.matches || event.defaultPrevented ||
        event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;

    const target = document.getElementById(link.hash.slice(1));
    if (target) target.focus({ preventScroll: true });
    setMenu(false);
  });

  document.querySelector(".site-header").addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || desktop.matches || !menuIsOpen()) return;

    setMenu(false);
    toggle.focus();
  });

  desktop.addEventListener("change", syncMenu);
  syncMenu();
}
