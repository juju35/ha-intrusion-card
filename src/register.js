// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------
import { pickerDefine } from "./card-picker.js";
import { VERSION } from "./core.js";
import { IntrusionCard } from "./full-card.js";
import { IntrusionMiniCard } from "./mini-card.js";
import { IntrusionCardEditor, IntrusionMiniCardEditor } from "./visual-editors.js";

export const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};
define("intrusion-card", IntrusionCard);
define("intrusion-mini-card", IntrusionMiniCard);
define("intrusion-card-editor", IntrusionCardEditor);
define("intrusion-mini-card-editor", IntrusionMiniCardEditor);

window.customCards = window.customCards || [];
for (const card of [
  {
    type: "intrusion-card",
    name: "Intrusion Card",
    description: "The addresses banned by CrowdSec and Fail2ban: how many hour after hour, the last ones, what they look for and where they come from.",
  },
  {
    type: "intrusion-mini-card",
    name: "Intrusion Mini Card",
    description: "Calm or under attack, and what the attack is after, with a detail button to the full card.",
  },
]) {
  if (!window.customCards.some((c) => c.type === card.type))
    window.customCards.push({ ...card, preview: true, documentationURL: "https://github.com/juju35/ha-intrusion-card" });
}

console.info(
  `%c INTRUSION-CARD %c v${VERSION} `,
  "color: white; background: #c2382b; font-weight: 700;",
  "color: #c2382b; background: white; font-weight: 700;",
);
