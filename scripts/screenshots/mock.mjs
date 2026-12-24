// Mock intrusions for the screenshots and the tests, on a fixed clock (NOW): the addresses are those reserved for
// documentation, the figures are invented.
export const NOW = Date.parse("2026-06-23T14:22:00+02:00");
const MIN = 60000;
const HOUR = 60 * MIN;
const iso = (ms) => new Date(ms).toISOString();

// Bans of each hour since a day, the last hour at the end: [CrowdSec, Fail2ban].
const ATTACK = [[1, 0], [0, 0], [2, 0], [1, 0], [0, 0], [1, 0], [3, 0], [1, 1], [1, 0], [0, 0], [0, 1], [2, 0], [4, 0], [2, 1], [1, 0], [2, 0], [0, 1], [0, 0], [2, 0], [2, 1], [1, 0], [2, 0], [1, 4], [9, 3]];
const CALM = [[1, 0], [0, 0], [2, 0], [1, 0], [0, 0], [1, 0], [3, 0], [1, 1], [1, 0], [0, 0], [0, 1], [2, 0], [2, 0], [0, 1], [1, 0], [2, 0], [0, 1], [0, 0], [2, 0], [2, 1], [1, 0], [2, 0], [0, 1], [0, 0]];
const NETS = ["203.0.113", "198.51.100", "192.0.2"];
const SCENARIOS = ["crowdsecurity/ssh-bf", "crowdsecurity/ssh-slow-bf", "crowdsecurity/http-probing", "crowdsecurity/ssh-bf", "crowdsecurity/http-cve-2021-41773", "crowdsecurity/ssh-bf", "LePresidente/http-generic-403-bf", "crowdsecurity/ssh-bf"];
const COUNTRIES = ["NL", "SG", "BR", "NL", "US", "NL", "US", "BR", "NL", "US", "SG", "FR"];
const JAILS = ["sshd", "ha-login", "nginx-http-auth"];
const JAIL_NAMES = { sshd: "fail2ban sshd", "ha-login": "fail2ban home-assistant", "nginx-http-auth": "fail2ban nginx-http-auth" };

const go = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 3600)}h${Math.floor((s % 3600) / 60)}m${s % 60}s`;
};

// `state`: "attack", "calm", "empty" or "off"; `source`: "both", "crowdsec" (every decision), "bans" (ten addresses and
// figures) or "fail2ban"; `history`: false without a recorder; `geo`: false without the countries.
export const mockHass = ({ dark = false, state = "attack", source = "both", history = true, geo = true, calls = [] } = {}) => {
  const states = {};
  const entities = {};
  const rows = {};
  const off = state === "off";
  const add = (entity_id, value, attributes, entity) => {
    states[entity_id] = { entity_id, state: off ? "unavailable" : String(value), attributes: off ? {} : attributes, last_changed: iso(NOW - MIN), last_updated: iso(NOW) };
    if (entity) entities[entity_id] = { entity_id, platform: "crowdsec", labels: [], ...entity };
  };
  const hours = state === "calm" ? CALM : state === "empty" ? CALM.map(() => [0, 0]) : ATTACK;
  // The times of the bans of a source, oldest first.
  const times = (k) => hours.flatMap((h, i) => Array.from({ length: h[k] }, (_, j) => NOW - (23 - i) * HOUR - Math.round(((h[k] - j) * 53 * MIN) / (h[k] + 0.4))));
  const start = NOW - 25 * HOUR;

  if (source !== "fail2ban") {
    const came = times(0);
    const total = state === "empty" ? 0 : state === "calm" ? 52 : 61;
    const old = Math.max(0, total - came.length);
    const at = [...Array.from({ length: old }, (_, i) => start - (old - i) * 40 * MIN), ...came];
    const decisions = at.map((_t, i) => {
      const k = at.length - 1 - i;
      const fresh = state === "calm" ? 82 * MIN - k * 34 * MIN : 232 * MIN - k * 14 * MIN;
      return {
        id: 4000 + i, origin: "crowdsec", type: "ban", scope: "Ip", value: `${NETS[(k * 2) % 3]}.${(k * 37 + 42) % 250}`, scenario: SCENARIOS[k % SCENARIOS.length],
        duration: go(Math.max(9 * MIN + ((k * 7) % 50) * MIN, fresh)), ...(geo ? { country: COUNTRIES[k % COUNTRIES.length] } : {}),
      };
    });
    const id = source === "bans" ? "sensor.crowdsec_active_bans" : "sensor.crowdsec_active_decisions";
    rows[id] = [{ s: String(old), lu: start / 1000 }, ...came.map((t, i) => ({ s: String(old + i + 1), lu: t / 1000 }))];
    if (source === "bans") {
      const on = { device_id: "crowdsec" };
      const last = decisions.at(-1);
      const top = (key) => Object.fromEntries(Object.entries(Object.groupBy(decisions, (d) => d[key])).map(([k, l]) => [k, l.length]).sort((a, b) => b[1] - a[1]).slice(0, 5));
      add(id, decisions.length, { bans: decisions.slice(-10).reverse().map((d) => ({ value: d.value, scope: d.scope, scenario: d.scenario, country: d.country })) }, { ...on, translation_key: "active_bans" });
      add("sensor.crowdsec_alerts_24h", came.length, { top_countries: geo ? top("country") : {}, top_scenarios: top("scenario") }, { ...on, translation_key: "alerts_24h" });
      add("sensor.crowdsec_bans_last_hour", hours.at(-1)[0], {}, { ...on, translation_key: "bans_last_hour" });
      add("sensor.crowdsec_last_ban", last?.value ?? "unknown", last ? { scenario: last.scenario, country: last.country, banned_at: iso(at.at(-1)) } : {}, { ...on, translation_key: "last_ban" });
    } else add(id, decisions.length, { decisions, geolocation: geo, friendly_name: "CrowdSec Active Decisions" }, { device_id: "crowdsec" });
  }

  if (source === "both" || source === "fail2ban") {
    const came = times(1);
    const total = state === "empty" ? 0 : state === "calm" ? 22 : 26;
    const old = Math.max(0, total - came.length);
    const lists = Object.fromEntries(JAILS.map((j) => [j, []]));
    const jail = (i) => JAILS[(total - 1 - i) % 5 === 0 ? 1 : (total - i) % 3 ? 0 : 2];
    const ip = (i) => `${NETS[(i + 1) % 3]}.${(i * 41 + 7) % 250}`;
    for (let i = 0; i < old; i++) lists[jail(i)].push(ip(i));
    for (const j of JAILS) rows[`sensor.fail2ban_${j.replaceAll("-", "_")}`] = [{ s: lists[j].at(-1) ?? "None", a: { current_bans: [...lists[j]] }, lu: start / 1000 }];
    came.forEach((t, k) => {
      const j = jail(old + k);
      lists[j].push(ip(old + k));
      rows[`sensor.fail2ban_${j.replaceAll("-", "_")}`].push({ s: ip(old + k), a: { current_bans: [...lists[j]] }, lu: t / 1000 });
    });
    // Set in YAML: not in the registry of the entities.
    for (const j of JAILS) add(`sensor.fail2ban_${j.replaceAll("-", "_")}`, lists[j].at(-1) ?? "None", { current_bans: lists[j], total_bans: lists[j].slice(-10), friendly_name: JAIL_NAMES[j] });
  }

  return {
    language: "en",
    locale: { language: "en", number_format: "language", time_format: "24" },
    themes: { darkMode: dark },
    user: { is_admin: true, name: "Admin" },
    config: { components: ["crowdsec", "history"], time_zone: "Europe/Paris" },
    states,
    entities,
    devices: { crowdsec: { id: "crowdsec", name: "CrowdSec" } },
    calls,
    callService: async (...args) => {
      calls.push(args);
    },
    callWS: async (msg) => {
      calls.push(msg);
      if (msg.type === "history/history_during_period" && history) return Object.fromEntries(msg.entity_ids.map((id) => [id, (rows[id] ?? []).map((r) => (msg.no_attributes ? { s: r.s, lu: r.lu } : r))]));
      throw { code: "unknown_command", message: `${msg.type} unknown` };
    },
  };
};
