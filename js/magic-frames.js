/* Interactive MagicBento frames: spotlight, reactive border glow, 3D tilt, particles, click ripple */

const FRAME_SELECTOR = [
  ".bento-tile",
  ".access-grid section",
  ".preview-grid figure",
  ".game-card",
  ".game-filters",
  ".management-row",
  ".game-stats > div",
  ".account-panel",
  ".auth-note",
  "[data-magic-frame]",
].join(", ");

const COMPACT_SELECTOR = ".bento-tile, .preview-grid figure, .game-stats > div, .auth-note, .game-card";
const SPOTLIGHT_RADIUS = 300;
const PARTICLE_COUNT = 12;
const MOBILE_BP = 768;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const boundFrames = new WeakSet();

const isMagicEnabled = () => !reducedMotion.matches && window.innerWidth > MOBILE_BP;

function bindFrame(frame) {
  if (!frame || boundFrames.has(frame)) return;
  boundFrames.add(frame);
  frame.classList.add("magic-frame");

  let hovered = false;
  let timers = [];
  let particles = [];
  const isCompact = frame.matches(COMPACT_SELECTOR);

  const clearParticles = () => {
    for (const id of timers) window.clearTimeout(id);
    timers = [];
    const active = particles;
    particles = [];
    for (const dot of active) {
      if (typeof dot.animate === "function") {
        const out = dot.animate(
          [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(0)" },
          ],
          { duration: 240, easing: "cubic-bezier(0.6, -0.28, 0.735, 0.045)", fill: "forwards" }
        );
        out.onfinish = () => dot.remove();
      } else {
        dot.remove();
      }
    }
  };

  const spawnParticles = () => {
    if (!isMagicEnabled() || !hovered) return;
    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const timerId = window.setTimeout(() => {
        if (!hovered || !frame.isConnected) return;
        const dot = document.createElement("span");
        dot.className = "magic-particle";
        dot.setAttribute("aria-hidden", "true");
        dot.style.left = `${(Math.random() * rect.width).toFixed(1)}px`;
        dot.style.top = `${(Math.random() * rect.height).toFixed(1)}px`;
        frame.appendChild(dot);
        particles.push(dot);

        if (typeof dot.animate !== "function") return;
        const dx = (Math.random() - 0.5) * 76;
        const dy = (Math.random() - 0.5) * 76;
        dot.animate(
          [
            { opacity: 0, transform: "scale(0)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 280, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "forwards" }
        );
        dot.animate(
          [
            { transform: "translate3d(0, 0, 0) scale(1)" },
            { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(1.15)` },
          ],
          {
            duration: 2000 + Math.random() * 1600,
            direction: "alternate",
            iterations: Infinity,
            easing: "ease-in-out",
          }
        );
      }, i * 80);
      timers.push(timerId);
    }
  };

  frame.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    hovered = true;
    spawnParticles();
  });

  frame.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !isMagicEnabled()) return;
    if (frame.contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) {
      return;
    }
    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const maxTilt = isCompact ? 6.5 : 2.2;
    const magStrength = isCompact ? 0.04 : 0.012;
    const rx = ((y - cy) / cy) * -maxTilt;
    const ry = ((x - cx) / cx) * maxTilt;
    const mx = (x - cx) * magStrength;
    const my = (y - cy) * magStrength;
    frame.classList.add("is-tilting");
    frame.style.transform = `perspective(1000px) translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  });

  frame.addEventListener("pointerleave", () => {
    hovered = false;
    clearParticles();
    frame.classList.remove("is-tilting");
    frame.style.transform = "";
  });

  frame.addEventListener("click", (event) => {
    if (reducedMotion.matches) return;
    const rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = event.clientX ? event.clientX - rect.left : rect.width / 2;
    const y = event.clientY ? event.clientY - rect.top : rect.height / 2;
    const ripple = document.createElement("span");
    ripple.className = "magic-ripple";
    ripple.setAttribute("aria-hidden", "true");
    ripple.style.left = `${x.toFixed(1)}px`;
    ripple.style.top = `${y.toFixed(1)}px`;
    frame.appendChild(ripple);
    const maxDim = Math.max(rect.width, rect.height);
    const scaleTarget = Math.max(22, Math.ceil((maxDim * 2.1) / 12));
    if (typeof ripple.animate === "function") {
      const anim = ripple.animate(
        [
          { transform: "translate(-50%, -50%) scale(0)", opacity: 0.6 },
          { transform: `translate(-50%, -50%) scale(${scaleTarget})`, opacity: 0 },
        ],
        { duration: 720, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
      );
      anim.onfinish = () => ripple.remove();
    } else {
      ripple.remove();
    }
  });
}

function initMagicFrames() {
  const scan = () => {
    for (const el of document.querySelectorAll(FRAME_SELECTOR)) {
      bindFrame(el);
    }
  };

  scan();

  let rafId = 0;
  let lastX = 0;
  let lastY = 0;

  const updateSpotlight = () => {
    rafId = 0;
    if (window.innerWidth <= MOBILE_BP) return;
    for (const frame of document.querySelectorAll(".magic-frame")) {
      if (frame.offsetParent === null) continue;
      const rect = frame.getBoundingClientRect();
      const x = lastX - rect.left;
      const y = lastY - rect.top;
      frame.style.setProperty("--mouse-x", `${x.toFixed(1)}px`);
      frame.style.setProperty("--mouse-y", `${y.toFixed(1)}px`);
      const nearX = Math.max(rect.left - lastX, 0, lastX - rect.right);
      const nearY = Math.max(rect.top - lastY, 0, lastY - rect.bottom);
      const dist = Math.hypot(nearX, nearY);
      frame.classList.toggle("is-magic-near", dist < SPOTLIGHT_RADIUS * 0.65);
    }
  };

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || window.innerWidth <= MOBILE_BP) return;
    lastX = event.clientX;
    lastY = event.clientY;
    if (!rafId) rafId = window.requestAnimationFrame(updateSpotlight);
  }, { passive: true });

  const main = document.querySelector("main");
  if (main && "MutationObserver" in window) {
    let scheduled = false;
    const mo = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        scan();
      });
    });
    mo.observe(main, { subtree: true, childList: true });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initMagicFrames, { once: true });
} else {
  initMagicFrames();
}
