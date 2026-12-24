// ---------------------------------------------------------------------------
// The mini card: the header, and what the attack is after; its detail button unfolds the full card
// ---------------------------------------------------------------------------
import { HOUR } from "./bans-data.js";
import { IntrusionCard } from "./full-card.js";
import { esc } from "./helpers.js";

export class IntrusionMiniCard extends IntrusionCard {
  static get mini() {
    return true;
  }

  static getConfigElement() {
    return document.createElement("intrusion-mini-card-editor");
  }

  // What most of those of the last hour were after, while the attack lasts.
  _miniLine() {
    if (this._data.gone || !this._attack()) return "";
    const since = this._now() - HOUR;
    const seen = new Map();
    for (const b of this._data.bans) {
      if (!(b.at >= since)) continue;
      const why = this._why(b.target, b.why);
      seen.set(why, (seen.get(why) ?? 0) + 1);
    }
    const first = [...seen].sort((a, b) => b[1] - a[1])[0];
    return first ? `<div class="row one ends s-alert"><span class="nm">${esc(first[0])}</span><span class="sm ctx">${esc(this._t("n_h", { n: this._num(first[1]) }))}</span></div>` : "";
  }
}
