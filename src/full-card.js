// ---------------------------------------------------------------------------
// The full card: how many are banned, hour after hour, the last ones, what they look for and where they come from
// ---------------------------------------------------------------------------
import { HOUR, HOURS, idsOf, readBans, sourcesOf } from "./bans-data.js";
import { IllustratedCard } from "./base-card.js";
import { ICONS } from "./core.js";
import { esc, svgIcon } from "./helpers.js";
import { ensureHistory, historyOf, store } from "./store.js";

// The addresses shown at first, then by each press of the button below them.
const FIRST = 4;
const STEP = 40;
// The lines of an unfolded section.
const LINES = 6;
const NAMES = { crowdsec: "CrowdSec", fail2ban: "Fail2ban" };
const COLOURS = { crowdsec: "sleep", fail2ban: "info" };
const RANKS = ["alert", "warn", "info", "sleep", "na", "na"];

export class IntrusionCard extends IllustratedCard {
  constructor() {
    super();
    this._shown = FIRST;
  }

  static getConfigElement() {
    return document.createElement("intrusion-card-editor");
  }

  getCardSize() {
    return this._isFolded() ? 3 : 12;
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._shown = FIRST;
  }

  _title() {
    return this._t("name");
  }

  // What the render depends on: language, theme, the sensors found and their states, the histories, the minute.
  _signature() {
    const h = this._hass;
    // The sensors of Fail2ban are not in the registry: looked for again when an entity comes or goes.
    const count = Object.keys(h.states ?? {}).length;
    if (h.entities !== this._entities || count !== this._count || this._config !== this._from) {
      this._entities = h.entities;
      this._count = count;
      this._from = this._config;
      const found = sourcesOf(h);
      // A Fail2ban sensor has no attribute while it is unavailable: kept once seen.
      for (const j of this._sources?.jails ?? []) if (h.states[j.active] && !found.jails.some((x) => x.active === j.active)) found.jails.push(j);
      this._sources = found;
      this._ids = idsOf(found);
    }
    return [h.language, h.locale, h.themes?.darkMode, h.entities, count, store.rev, Math.floor(this._now() / 60000), ...this._ids.map((id) => h.states?.[id])];
  }

  _collect() {
    this._signature();
    if (!this._ids.length) return;
    const jails = new Set(this._sources.jails.map((j) => j.active));
    // The history up to its last answer, then the present state.
    const history = (id) => {
      const rows = historyOf(id);
      const st = this._hass.states?.[id];
      const at = Date.parse(st?.last_updated);
      if (!rows?.length || !st || !(at > rows.at(-1).at)) return rows;
      const list = st.attributes?.current_bans;
      return [...rows, { at, state: st.state, ...(jails.has(id) ? { list: Array.isArray(list) ? list : undefined } : {}) }];
    };
    this._data = readBans(this._hass, this._sources, this._now(), history);
  }

  _loadData() {
    if (!this._ids?.length || !this._onScreen()) return;
    const { decisions, bans, jails } = this._sources;
    const counts = [...decisions, ...bans].map((s) => s.active);
    if (counts.length) ensureHistory(this._hass, counts, this._now(), false);
    if (jails.length) ensureHistory(this._hass, jails.map((s) => s.active), this._now(), true);
  }

  _emptyText() {
    return this._ids.length ? null : this._t("no_source");
  }

  _attack() {
    const from = Number(this._config.attack_from);
    return (this._data.fresh ?? 0) >= (from > 0 ? from : 5);
  }

  _level() {
    if (this._data.gone) return "na";
    return this._attack() ? "alert" : "ok";
  }

  _pillText() {
    const { gone, fresh, total } = this._data;
    if (gone) return this._t("offline");
    if (fresh === null) return this._p("blocked", total);
    return fresh ? this._p("banned", fresh) : this._t("calm");
  }

  _statsText() {
    const { gone, fresh, total } = this._data;
    return gone || fresh === null ? [] : [this._p("blocked", total)];
  }

  _scene() {
    return !this._data.gone && this._attack() ? "atk" : "calm";
  }

  _sceneInfo() {
    const { fresh, total, gone } = this._data;
    return { fresh: this._scene() === "atk" ? `+${this._num(fresh)}` : "", total: gone ? "" : this._num(total) };
  }

  // "3 h 52 min", "48 min", "6 d".
  _left(ms) {
    const m = Math.round(ms / 60000);
    if (m < 60) return this._t("dur_min", { n: this._num(m) });
    const h = Math.floor(m / 60);
    if (h >= 48) return this._t("dur_d", { n: this._num(Math.floor(h / 24)) });
    return m % 60 ? `${this._t("dur_h", { n: this._num(h) })} ${this._t("dur_min", { n: this._num(m % 60) })}` : this._t("dur_h", { n: this._num(h) });
  }

  // What they were after in plain words, else the word of the source.
  _why(target, raw) {
    return target ? this._t(`t_${target}`) : String(raw || "").split("/").at(-1);
  }

  _place(code) {
    try {
      return new Intl.DisplayNames([this._loc()], { type: "region" }).of(code) || code;
    } catch (_e) {
      return code;
    }
  }

  _figures() {
    const { fresh, sources } = this._data;
    const box = (v, text, level) => `<div class="tile s-${level}"><span class="big ctx">${esc(v)}</span><span class="sm">${esc(text)}</span></div>`;
    const all = sources.map((s) => box(this._num(s.count), NAMES[s.key], COLOURS[s.key]));
    if (fresh !== null) all.unshift(box(this._num(fresh), this._t("new_h"), this._level()));
    return `<div class="g${all.length > 2 ? 3 : 2}">${all.join("")}</div>`;
  }

  // A bar per hour, one colour per source, the last hour at the right.
  _chart() {
    const { hours, sources } = this._data;
    if (this._config.show_chart === false || !hours) return "";
    const most = Math.max(...hours.map((h) => h.crowdsec + h.fail2ban));
    // Three lines at whole numbers: 6, 12, 15, 30, 60… A calm day stays low.
    const step = [2, 3, 4, 5, 10, 15, 20, 25, 50, 100, 200, 250, 500, 1000].find((s) => s * 3 >= most) ?? Math.ceil(most / 3);
    const now = this._now();
    const lines = [3, 2, 1].map((i) => `<span class="gl" style="bottom:${(i * 100) / 3}%"><i>${esc(this._num(i * step))}</i></span>`).join("");
    const bars = hours
      .map((h, i) => {
        const n = h.crowdsec + h.fail2ban;
        const at = now - (HOURS - i) * HOUR;
        const part = (k) => (h[k] ? `<b class="s-${COLOURS[k]}" style="height:${((h[k] / (3 * step)) * 100).toFixed(1)}%"></b>` : "");
        return `<span class="hr" title="${esc(`${this._hour(at)} – ${this._hour(at + HOUR)} · ${this._num(n)}`)}">${part("fail2ban")}${part("crowdsec")}</span>`;
      })
      .join("");
    const said = `${this._t("per_hour")}: ${hours.map((h) => this._num(h.crowdsec + h.fail2ban)).join(", ")}`;
    const day = this._date(now - HOURS * HOUR, { weekday: "short", hour: "numeric", minute: "2-digit" });
    const legend = sources.length > 1 ? `<span class="legs">${sources.map((s) => `<span class="leg s-${COLOURS[s.key]}"><i></i>${NAMES[s.key]}</span>`).join("")}</span>` : "";
    return `<div class="tile chart"><div class="chead"><span class="nm">${esc(this._t("per_hour"))}</span>${legend}</div>
      <div class="plot" role="img" aria-label="${esc(said)}">${lines}<div class="hrs">${bars}</div></div>
      <div class="axis sm"><span>${esc(day)}</span><span class="mid">${esc(this._hour(now - 12 * HOUR))}</span><span>${esc(this._t("now"))}</span></div></div>`;
  }

  _code(code) {
    return `<span class="cc"${code ? ` title="${esc(this._place(code))}"` : ""}>${esc(code ?? "–")}</span>`;
  }

  _last() {
    const { bans, hidden } = this._data;
    if (this._config.show_bans === false || !bans.length) return "";
    const longest = Math.max(...bans.map((b) => b.left ?? 0));
    const placed = bans.some((b) => b.country);
    const two = this._data.sources.length > 1;
    const rows = bans
      .slice(0, this._shown)
      .map((b) => {
        const left = longest
          ? `<span class="left">${b.left === null ? '<span class="sm">–</span>' : `<span class="sm">${esc(this._left(b.left))}</span><span class="bar s-na"><b style="width:${Math.max(2, Math.round((b.left / longest) * 100))}%"></b></span>`}</span>`
          : "";
        const src = two ? `<span class="src s-${COLOURS[b.src]}" title="${NAMES[b.src]}">${NAMES[b.src]}</span>` : "";
        return `<button class="ban" data-key="${esc(`${b.src}${b.ip}`)}" data-action="more" data-arg="${esc(b.id)}">${placed ? this._code(b.country) : ""}<span class="col"><span class="nm">${esc(b.ip)}</span><span class="sm">${esc(this._why(b.target, b.why))}</span></span>${src}${left}</button>`;
      })
      .join("");
    const rest = bans.length - Math.min(this._shown, bans.length);
    const line = (action, text, turned) => `<button class="tile rest" data-action="${action}"><span class="nm">${esc(text)}</span>${svgIcon(ICONS.chevron, turned ? "up" : "")}</button>`;
    let foot = "";
    if (rest) foot = line("rest", this._p("others", rest + hidden), false);
    else if (this._shown > FIRST && bans.length > FIRST) foot = line("less", this._t("less"), true);
    if (!rest && hidden) foot = `<div class="sm unlisted">${esc(this._t("unlisted", { n: this._num(hidden) }))}</div>${foot}`;
    return `<div class="sect sm"><span>${esc(this._t("last"))}</span>${longest ? `<span>${esc(this._t("left"))}</span>` : ""}</div><div class="tile bans">${rows}</div>${foot}`;
  }

  _section(key, icon, level, summary, side, rows) {
    const open = this._open === key;
    return `<div class="tile" data-key="${key}"><button class="shead s-${level}" data-action="fold" data-arg="${key}" aria-expanded="${open}"><span class="ci">${svgIcon(icon)}</span><span class="col"><span class="nm">${esc(this._t(key))}</span><span class="sm">${esc(
      open ? side : summary,
    )}</span></span>${svgIcon(ICONS.chevron, "chev")}</button>${open ? `<div class="lines">${rows}</div>` : ""}</div>`;
  }

  _targets() {
    const { targets } = this._data;
    if (this._config.show_targets === false || !targets.length) return "";
    const rows = targets.slice(0, LINES).map(({ key, n }, i) => {
      const known = `t_${key}` in ICONS;
      return `<div class="ln s-${RANKS[i]}"><span class="ctx">${svgIcon(ICONS[known ? `t_${key}` : "t_other"])}</span><span class="nm">${esc(known ? this._t(`t_${key}`) : key)}</span><span class="n">${esc(this._num(n))}</span><span class="bar"><b style="width:${Math.round((n / targets[0].n) * 100)}%"></b></span></div>`;
    });
    const top = targets[0].key;
    return this._section("targets", ICONS.targets, "warn", this._t("mostly", { x: `t_${top}` in ICONS ? this._t(`t_${top}`) : top }), this._sourcesText(), rows.join(""));
  }

  // One integration tells the alerts of the day, not the bans in force.
  _sourcesText() {
    return this._sources.bans.length ? this._t("alerts_day") : this._p("blocked", this._data.total);
  }

  _countries() {
    const { countries, placed, total } = this._data;
    if (this._config.show_countries === false || !countries.length) return "";
    const rows = countries.slice(0, LINES).map(
      ({ key, n }) => `<div class="ln s-na">${this._code(key)}<span class="nm">${esc(this._place(key))}</span><span class="n">${esc(this._num(n))}</span><span class="bar"><b style="width:${Math.round((n / countries[0].n) * 100)}%"></b></span></div>`,
    );
    const names = countries.slice(0, 3).map((c) => this._place(c.key)).join(", ");
    const side = placed === null ? this._t("alerts_day") : this._t("known", { a: this._num(placed), b: this._num(total) });
    return this._section("countries", ICONS.earth, "info", names, side, rows.join(""));
  }

  _body() {
    const { gone, total } = this._data;
    if (gone) return `<div class="note s-alert">${esc(this._t("gone"))}</div>`;
    return `${this._figures()}${this._chart()}${total ? "" : `<div class="tile sm">${esc(this._t("nobody"))}</div>`}${this._last()}${this._targets()}${this._countries()}`;
  }

  _action(action, arg) {
    if (action === "more") this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: arg }, bubbles: true, composed: true }));
    else if (action === "rest" || action === "less") {
      this._shown = action === "less" ? FIRST : this._shown + STEP;
      this._redraw();
    }
  }
}
