// Every capture of screenshots/: the stills (stills.mjs) and the GIFs (animations.mjs), each with its dark twin. The
// screenshots test reads it to flag a file of screenshots/ that no script produces any more.
// A light shot and its dark twin, both in English.
const pair = (file, extra = {}) => [
  { file, theme: "light", ...extra },
  { file: `${file}-dark`, theme: "dark", ...extra },
];

export const FULL = 480;
export const MINI = 400;
export const SHOTS = [
  // The full card during an attack.
  ...pair("card", { tag: "intrusion-card", config: {} }),
  // Nothing new.
  ...pair("card-calm", { tag: "intrusion-card", config: {}, hass: { state: "calm" } }),
  // What they look for, then where they come from, unfolded.
  ...pair("card-targets", { tag: "intrusion-card", config: { show_chart: false, show_bans: false }, clicks: ['[data-arg="targets"]'] }),
  ...pair("card-countries", { tag: "intrusion-card", config: { show_chart: false, show_bans: false }, clicks: ['[data-arg="countries"]'] }),
  // Without the illustration.
  ...pair("card-classic", { tag: "intrusion-card", config: { illustration: false }, hass: { state: "calm" } }),
  // The mini card: an attack, nothing new, and unfolded by its detail button.
  ...pair("mini-card", { tag: "intrusion-mini-card", config: {}, width: MINI }),
  ...pair("mini-card-calm", { tag: "intrusion-mini-card", config: {}, hass: { state: "calm" }, width: MINI }),
  ...pair("mini-card-zoom", { tag: "intrusion-mini-card", config: {}, clicks: ['[data-action="zoom"]'] }),
];

export const GIFS = [
  // Nothing new: a robot goes away.
  { name: "banner", tag: "intrusion-card", width: 480, banner: true, config: {}, hass: { state: "calm" } },
  // An attack: the shield holds.
  { name: "banner-attack", tag: "intrusion-card", width: 480, banner: true, config: {} },
];
