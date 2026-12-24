// ---------------------------------------------------------------------------
// The header's scene: a castle behind its shield, robots at the gate during an attack, one that goes away when it is calm
// ---------------------------------------------------------------------------
import { BACKDROP, GRADIENTS, GROUND_TILE, MOAT, OBJECTS, ROBOT_HIT, ROBOT_ONE, ROBOT_SAD, ROBOT_TWO, WALL_TILE } from "./scene-art.js";

// Drawn by day in a 520 × 90 box, whose right half holds the scene and whose 10 px ground is at its bottom. What never
// moves (scene-art.js) ships as images set in the style sheet: the wall and the ground repeat over any width, the
// objects are anchored to the right edge. What moves or tells the state is drawn over them in a light inline SVG, without
// ids: several cards share a page safely. Every animation lasts a divisor of 6 s, so that a 6 s recording loops.
export const SCENE_W = 520;

// A colour by night: the wall (`back`) and the skies go deep blue, the objects are only dimmed, their whites a bit more.
export const nightColour = (hex, back) => {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const light = (rgb[0] + rgb[1] + rgb[2]) / 3;
  const sky = rgb[2] - rgb[0] > 22 && light > 172;
  const [keep, to, mix] = back || sky ? [0.3, [22, 36, 70], 0.42] : [light > 205 ? 0.62 : 0.7, [26, 36, 62], 0.13];
  return `#${rgb.map((v, i) => Math.round(v * keep * (1 - mix) + to[i] * mix).toString(16).padStart(2, "0")).join("")}`;
};
const tone = (svg, night, back = false) => (night ? svg.replace(/#[0-9a-f]{6}\b/gi, (hex) => nightColour(hex, back)) : svg);

// The text and line settings every drawing shares.
const PEN = 'stroke-linecap="round" stroke-linejoin="round" font-family="Roboto,Arial,sans-serif" font-weight="700" text-anchor="middle"';
const image = (width, height, body) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g ${PEN}>${body}</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent)}")`;
};
const tile = ({ width, back, front }, height, night) => `${image(width, height, tone(back, night, true) + tone(front, night))} right 0 top 0 / ${width}px ${height}px repeat-x`;

const sheets = new Map();
// The style rules of the images, set apart from the header: they are long and change only with the state and the night.
export const sceneStyle = (state, night) => {
  const key = `${state} ${night}`;
  if (!sheets.has(key)) {
    const objects = `<defs>${GRADIENTS}</defs>${OBJECTS.map((part) => part[state] ?? part).join("")}`;
    sheets.set(
      key,
      `  .banner { background: ${tile(WALL_TILE, 80, night)}; }
  .scene-art { background: ${image(SCENE_W, 80, tone(BACKDROP, night, true) + tone(objects, night))} 0 0 / ${SCENE_W}px 80px no-repeat; }
  .strip { background: ${image(144, 10, tone(MOAT, night, true))} right calc(-1 * var(--shift)) top 0 / 144px 10px no-repeat, ${tile(GROUND_TILE, 10, night)}; }`,
    );
  }
  return sheets.get(key);
};

const line = (d, stroke, w, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${extra}/>`;
const label = (x, y, size, fill, text) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}">${text}</text>`;

const SUN = `<g class="sun"><path d="${Array.from({ length: 12 }, (_, i) => {
  const [c, s] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)];
  const far = i % 2 ? 10.9 : 9.5;
  return `M${(352 + 7.7 * c).toFixed(1)} ${(12 + 7.7 * s).toFixed(1)}L${(352 + far * c).toFixed(1)} ${(12 + far * s).toFixed(1)}`;
}).join("")}" fill="none" stroke="#ffd45c" stroke-width="1.1"/></g><circle cx="352" cy="12" r="5.5" fill="#ffd25e"/>`;
const STARS = [[266, 8], [280, 20], [298, 6], [316, 15], [334, 5], [372, 8], [380, 20]].map(([x, y], i) => `<circle class="star s${i % 2}" cx="${x}" cy="${y}" r=".6" fill="#ffffff"/>`).join("");
const MOON = '<circle cx="352" cy="12" r="5.5" fill="#f1ecd2"/><circle cx="350.2" cy="10.6" r="1.3" fill="#cfc8a6"/><circle cx="353.8" cy="13.8" r="1.6" fill="#cfc8a6"/>';
const WINDOWS = [408, 502].map((x) => `<path d="M${x - 2.8} 52.5V43.5a2.8 3 0 0 1 5.6 0V52.5Z" fill="#ffd27a"/>${line(`M${x} 41v11.5M${x - 2.8} 47h5.6`, "#7a5a2c", 0.6)}`).join("");
const TORCHES = [426.5, 483.5].map((x, i) => `<g class="torch t${i}"><path d="M${x} 61q-5-4 .4-12q4.8 7 .2 12z" fill="#ff8c25"/><path d="M${x} 60.5q-2.2-2 .1-6q2.2 3.4 .1 6z" fill="#fff0b0"/></g>`).join("");
const SHOCK = `<g class="shock">${line("M380 40l8-5M382 48h9M376 32l4-8", "#ffb020", 2.4)}<path d="M377 41l3 1-1 3 3-1.5 2 2.5 .4-3.5 3.3-.8-3-1.7 .8-3-2.8 1.7-2.3-2.5z" fill="#ffe27a"/></g>`;

// `state`: "atk" (many bans within the hour) or "calm"; `fresh`: the bans of the last hour, or ""; `total`: those in force.
export const sceneSvg = (state, night, { fresh = "", total = "" } = {}) => {
  const w = Math.max(24, 5.4 * fresh.length + 14);
  const tag = fresh ? `<rect x="${298 - w / 2}" y="13" width="${w}" height="14" rx="7" fill="#ffffff" stroke="#b9c4d2" stroke-width=".6"/>${label(298, 23.2, 9, "#a5271c", fresh)}` : "";
  const robots =
    state === "atk"
      ? `<g class="bot b0">${tone(ROBOT_ONE, night)}</g><g class="bot b1">${tone(ROBOT_TWO, night)}</g><g class="hit">${tone(ROBOT_HIT, night)}</g>${SHOCK}${tag}`
      : `<g class="away">${tone(ROBOT_SAD, night)}</g>${label(357, 49.5, Math.min(14.5, 34 / (0.62 * Math.max(1, total.length))).toFixed(1), night ? "#2c1c10" : "#4a2f1c", total)}`;
  const body = `${night ? STARS + MOON + WINDOWS : SUN}${TORCHES}${robots}`;
  return `<svg class="scene" viewBox="0 0 ${SCENE_W} 80" aria-hidden="true" focusable="false"><g ${PEN}>${body}</g></svg>`;
};
