/* Ribbon Field Canvas Background — emerald-obsidian adaptation of 21st.dev stripes */

const CONFIG = {
  angle: 135,
  centerX: 50,
  centerY: 50,
  scale: 68,
  softness: 26,
  wave: 12,
  distortion: 28,
  grain: 100,
  vignette: 40,
  seed: 1,
  veil: 0.46,
};

const BAND_TOKENS = [
  { token: "--color-ribbon-base", pos: 40 },
  { token: "--color-ribbon-mist", pos: 47 },
  { token: "--color-ribbon-accent", pos: 50 },
  { token: "--color-ribbon-deep", pos: 63 },
  { token: "--color-ribbon-tail", pos: 100 },
];

const FALLBACK_HEX = ["#040907", "#1f6b47", "#18a65a", "#061b12", "#082422"];

function parseHex(value, fallback) {
  const clean = (value || fallback).trim().replace("#", "");
  const hex = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.slice(0, 6);
  const num = Number.parseInt(hex, 16);
  if (Number.isNaN(num)) return parseHex(fallback, "#000000");
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x < edge0 ? 0 : 1;
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hashNoise(x, y, seed) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function buildBands() {
  const styles = getComputedStyle(document.documentElement);
  const colors = BAND_TOKENS.map((item, idx) =>
    parseHex(styles.getPropertyValue(item.token), FALLBACK_HEX[idx])
  );
  // Segment midpoints between sorted stop positions (40, 47, 50, 63, 100)
  const edges = [0.432, 0.485, 0.571, 0.806];
  return { colors, edges };
}

function renderRibbon(canvas) {
  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const maxEdge = 960;
  const ratio = Math.min(1, maxEdge / Math.max(vw, vh));
  const width = Math.max(160, Math.round(vw * ratio));
  const height = Math.max(160, Math.round(vh * ratio));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  const { colors, edges } = buildBands();
  const image = ctx.createImageData(width, height);
  const data = image.data;

  const rad = (CONFIG.angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const cx = CONFIG.centerX / 100;
  const cy = CONFIG.centerY / 100;
  const scaleFactor = 0.72 + (CONFIG.scale / 100) * 0.52;
  const waveAmp = (CONFIG.wave / 100) * 0.35;
  const distortAmp = (CONFIG.distortion / 100) * 0.11;
  const feather = (CONFIG.softness / 100) * 0.085;
  const vigStrength = (CONFIG.vignette / 100) * 0.85;
  const grainAmp = (CONFIG.grain / 100) * 14;
  const keep = 1 - CONFIG.veil;
  const twoPi = Math.PI * 2;

  let offset = 0;
  for (let y = 0; y < height; y++) {
    const v = y / height;
    const dv = v - cy;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const du = u - cx;

      const along = du * dx + dv * dy;
      const cross = -du * dy + dv * dx;

      // Exact Ribbon Field wave + gentle organic distortion
      const waveOffset = waveAmp * Math.sin(cross * 2.4 * twoPi);
      const distortOffset = distortAmp * Math.sin(cross * 1.15 * twoPi + along * 1.8 * Math.PI + CONFIG.seed);
      const pos = Math.max(0, Math.min(1, 0.5 + (along + waveOffset + distortOffset) / scaleFactor));

      // Blend sequentially across feathered stripe edges
      let r = colors[0][0];
      let g = colors[0][1];
      let b = colors[0][2];

      for (let i = 0; i < edges.length; i++) {
        const half = feather * (i === 1 ? 0.55 : 1);
        const mix = smoothstep(edges[i] - half, edges[i] + half, pos);
        if (mix > 0) {
          const next = colors[i + 1];
          r += (next[0] - r) * mix;
          g += (next[1] - g) * mix;
          b += (next[2] - b) * mix;
        }
      }

      // Radial vignette (52% to 100%) + obsidian veil for high text contrast
      const dist = Math.hypot(du * 2, dv * 2);
      const vig = 1 - smoothstep(0.52, 1.35, dist) * vigStrength;
      const shade = vig * keep;

      // Seeded bitmap grain
      const noise = (hashNoise(x, y, CONFIG.seed) - 0.5) * grainAmp;

      data[offset++] = Math.max(0, Math.min(255, r * shade + noise));
      data[offset++] = Math.max(0, Math.min(255, g * shade + noise));
      data[offset++] = Math.max(0, Math.min(255, b * shade + noise));
      data[offset++] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
}

function initRibbonBackground() {
  if (document.querySelector(".ribbon-bg")) return;
  const canvas = document.createElement("canvas");
  canvas.className = "ribbon-bg";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  renderRibbon(canvas);

  let resizeTimer = 0;
  let lastW = window.innerWidth;
  let lastH = window.innerHeight;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (Math.abs(window.innerWidth - lastW) < 24 && Math.abs(window.innerHeight - lastH) < 24) return;
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      renderRibbon(canvas);
    }, 180);
  }, { passive: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initRibbonBackground, { once: true });
} else {
  initRibbonBackground();
}
