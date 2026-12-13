export function initHeroMotion() {
  const hero = document.querySelector(".hero");
  const toggle = hero.querySelector(".motion-toggle");
  const label = toggle.querySelector(".motion-label");
  const parallax = hero.querySelector(".gallery-parallax");
  const headline = hero.querySelector(".headline-line:last-child > span");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(min-width: 48rem) and (hover: hover) and (pointer: fine)");
  let userPaused = false;
  let heroVisible = hero.getBoundingClientRect().top < innerHeight &&
    hero.getBoundingClientRect().bottom > 0;
  let frame = 0;

  function resetPointer() {
    cancelAnimationFrame(frame);
    frame = 0;
    parallax.style.removeProperty("--pointer-x");
    parallax.style.removeProperty("--pointer-y");
  }

  function syncMotion() {
    const running = !userPaused && !reducedMotion.matches && heroVisible && !document.hidden;
    hero.dataset.motion = running ? "running" : "paused";
    toggle.hidden = reducedMotion.matches;
    toggle.dataset.paused = String(userPaused);
    label.textContent = userPaused ? "Resume motion" : "Pause motion";

    if (!running) {
      delete hero.dataset.entrance;
      resetPointer();
    }
  }

  toggle.addEventListener("click", () => {
    userPaused = !userPaused;
    syncMotion();
  });

  hero.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || event.pointerType !== "mouse" ||
        hero.dataset.motion !== "running") return;

    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = hero.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      parallax.style.setProperty("--pointer-x", `${-y * 7}deg`);
      parallax.style.setProperty("--pointer-y", `${x * 9}deg`);
      frame = 0;
    });
  }, { passive: true });

  hero.addEventListener("pointerleave", resetPointer);
  finePointer.addEventListener("change", resetPointer);
  reducedMotion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      syncMotion();
    });
    observer.observe(hero);
  }

  syncMotion();
  if (hero.dataset.motion === "running") {
    hero.dataset.entrance = "";
    headline.addEventListener("animationend", (event) => {
      if (event.animationName === "headline-reveal") delete hero.dataset.entrance;
    });
  }
}
