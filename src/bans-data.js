// ---------------------------------------------------------------------------
// Who is banned, from the entities of Home Assistant: the CrowdSec integrations and Fail2ban
// ---------------------------------------------------------------------------
import { num, unavailableState } from "./helpers.js";

export const HOUR = 3600000;
export const HOURS = 24;

// What an attacker was after, from the name of a CrowdSec scenario or of a Fail2ban jail; the first that fits.
const TARGETS = [
  ["manual", /^manual\b|^cscli\b/],
  ["again", /recidiv/],
  ["ssh", /ssh/],
  ["home", /home-?assistant|\bhass?\b/],
  ["wordpress", /wordpress|\bwp\b|wp-login/],
  ["mail", /postfix|dovecot|exim|smtp|imap|\bpop3?\b|roundcube|sieve|\bmail/],
  ["database", /mysql|mariadb|pgsql|postgres|mongo|redis|mssql/],
  ["scan", /scan-?multi|port-?scan|iptables|firewall|\bnmap/],
  ["login", /auth|login|-bf\b|bruteforce|brute-force|bitwarden|vaultwarden|nextcloud|authelia|grafana|proxmox/],
  ["web", /http|nginx|apache|traefik|caddy|cve|vpatch|appsec|crawl|probing|bad-?bot|botsearch|\bphp/],
];
export const targetOf = (scenario) => {
  const s = String(scenario ?? "").toLowerCase();
  return TARGETS.find(([, re]) => re.test(s))?.[0] ?? null;
};

// "3h58m52.4s", as CrowdSec gives the time left; null when it is not a duration.
export const parseLeft = (v) => {
  const s = String(v ?? "");
  const parts = [...s.matchAll(/(\d+(?:\.\d+)?)(ms|h|m|s)/g)];
  if (!parts.length || parts.map((p) => p[0]).join("") !== s.replace(/^-/, "")) return null;
  const ms = parts.reduce((t, [, n, u]) => t + Number(n) * { h: HOUR, m: 60000, s: 1000, ms: 1 }[u], 0);
  return s.startsWith("-") ? 0 : ms;
};

const list = (v) => (Array.isArray(v) ? v : null);
const isFail2ban = (st) => !!(list(st?.attributes?.current_bans) && list(st.attributes.total_bans));

// The sensors to read: { decisions, bans, jails }, each with the entity ids that say something of its kind.
//  - decisions: a sensor that holds every decision in force, with the time left;
//  - bans: one device with a sensor for each figure, the last ten addresses, no time left;
//  - jails: the sensors of Fail2ban, one per jail. Set in YAML, they are not in the registry: told by their attributes.
export const sourcesOf = (hass) => {
  const states = hass?.states ?? {};
  const found = { decisions: [], bans: [], jails: [] };
  const devices = new Map();
  for (const e of Object.values(hass?.entities ?? {})) {
    if (e.platform !== "crowdsec" || !e.entity_id.startsWith("sensor.")) continue;
    if (["active_bans", "alerts_24h", "bans_last_hour", "last_ban"].includes(e.translation_key)) {
      const key = e.device_id ?? "";
      if (!devices.has(key)) devices.set(key, {});
      devices.get(key)[e.translation_key] = e.entity_id;
    } else if (list(states[e.entity_id]?.attributes?.decisions) || /active_decisions$/.test(e.entity_id)) found.decisions.push({ active: e.entity_id });
  }
  // Its agents have their own count of alerts, on their own device.
  found.bans = [...devices.values()].filter((d) => d.active_bans).map((d) => ({ active: d.active_bans, alerts: d.alerts_24h, hour: d.bans_last_hour, last: d.last_ban }));
  for (const [id, st] of Object.entries(states)) if (id.startsWith("sensor.") && isFail2ban(st)) found.jails.push({ active: id });
  return found;
};

export const idsOf = (s) => [...s.decisions, ...s.bans, ...s.jails].flatMap((x) => Object.values(x)).filter(Boolean);

// What a history tells: when bans came, { at, n, keys }, oldest first. Two lists are compared; without a list, a count
// that grows. The first row is only the start.
export const arrivals = (rows) => {
  const out = [];
  let last = null;
  for (const r of rows ?? []) {
    const now = { count: r.list ? r.list.length : num(r.state), list: r.list ?? null };
    if (now.count === null) continue;
    if (last) {
      const keys = now.list && last.list ? now.list.filter((k) => !last.list.includes(k)) : null;
      const n = keys ? keys.length : now.count - last.count;
      if (n > 0) out.push({ at: r.at, n, keys });
    }
    last = now;
  }
  return out;
};

// The word of a jail: "fail2ban sshd" → "sshd".
const jailOf = (st) => String(st.attributes.friendly_name ?? "").trim().split(/\s+/).at(-1) || st.entity_id.replace(/^.*?fail2ban_/, "");
const country = (v) => (/^[a-z]{2}$/i.test(v ?? "") ? v.toUpperCase() : null);

// The bans of a list without their time, newest first, given the times at which its count grew, newest first.
const dated = (bans, came) => {
  const times = [...came].reverse().flatMap((a) => Array(a.n).fill(a.at));
  return bans.map((b, i) => ({ ...b, at: b.at ?? times[i] ?? null }));
};
// One line per address: its most recent ban, the longest time left.
const byAddress = (bans) => {
  const map = new Map();
  for (const b of bans) {
    const known = map.get(b.ip);
    if (!known) map.set(b.ip, { ...b });
    else if ((b.left ?? 0) > (known.left ?? 0)) known.left = b.left;
  }
  return [...map.values()];
};
const tally = (entries) => {
  const map = new Map();
  for (const [k, n] of entries) map.set(k, (map.get(k) ?? 0) + n);
  return [...map].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n);
};

// `history(id)` → its rows { at, state, list } of the last 24 hours, or null when there is none (yet).
export const readBans = (hass, sources, now, history = () => null) => {
  const st = (id) => (id ? hass.states?.[id] : undefined);
  const crowdsec = { key: "crowdsec", count: 0, bans: [], came: [], known: false, on: false };
  const fail2ban = { key: "fail2ban", count: 0, bans: [], came: [], known: false, on: false };
  // The alerts of the last day, for a source that lists ten addresses only.
  const scenarios = [];
  const countries = [];
  let placed = 0;
  let fresh = null;
  let hourly = null;
  const alive = [];
  const add = (src, id) => {
    const s = st(id);
    const ok = !unavailableState(s) && s.state !== "unknown";
    alive.push(ok);
    const rows = history(id);
    const came = arrivals(rows).filter((a) => a.at > now - HOURS * HOUR);
    if (rows?.length) src.known = true;
    src.came.push(...came);
    src.on = true;
    return { s, ok, came };
  };

  for (const { active } of sources.decisions) {
    const { s, ok, came } = add(crowdsec, active);
    if (!ok) continue;
    // The time left was right when the sensor was read.
    const since = now - (Date.parse(s.last_updated) || now);
    const all = [...(list(s.attributes.decisions) ?? [])].filter((d) => d?.value).sort((a, b) => (num(b.id) ?? 0) - (num(a.id) ?? 0));
    const bans = byAddress(
      dated(
        all.map((d) => {
          const left = parseLeft(d.duration);
          return { ip: String(d.value), why: d.scenario, country: country(d.country), src: "crowdsec", id: active, left: left === null ? null : Math.max(0, left - since) };
        }),
        came,
      ),
    );
    crowdsec.count += list(s.attributes.decisions) ? bans.length : (num(s.state) ?? 0);
    crowdsec.bans.push(...bans);
    for (const b of bans) {
      scenarios.push([b.why, 1]);
      if (b.country) {
        placed++;
        countries.push([b.country, 1]);
      }
    }
  }
  for (const { active, alerts, hour, last } of sources.bans) {
    const { s, ok, came } = add(crowdsec, active);
    if (!ok) continue;
    const newest = st(last);
    const at = (ip) => (newest?.state === ip ? Date.parse(newest.attributes.banned_at) || null : null);
    const told = (list(s.attributes.bans) ?? []).filter((b) => b?.value);
    crowdsec.bans.push(...dated(told.map((b) => ({ ip: String(b.value), why: b.scenario, country: country(b.country), src: "crowdsec", id: active, left: null, at: at(b.value) })), came));
    crowdsec.count += num(s.state) ?? 0;
    const n = num(st(hour)?.state);
    if (n !== null) hourly = (hourly ?? 0) + n;
    const day = st(alerts)?.attributes ?? {};
    for (const [k, v] of Object.entries(day.top_scenarios ?? {})) scenarios.push([k, num(v) ?? 0]);
    for (const [k, v] of Object.entries(day.top_countries ?? {})) if (country(k)) countries.push([country(k), num(v) ?? 0]);
  }
  for (const { active } of sources.jails) {
    const { s, ok, came } = add(fail2ban, active);
    if (!ok) continue;
    const jail = jailOf(s);
    const when = new Map(came.flatMap((a) => (a.keys ?? []).map((k) => [k, a.at])));
    const bans = [...new Set((list(s.attributes.current_bans) ?? []).map(String))].reverse();
    fail2ban.bans.push(...bans.map((ip) => ({ ip, why: jail, country: null, src: "fail2ban", id: active, left: null, at: when.get(ip) ?? null })));
    if (bans.length) scenarios.push([jail, bans.length]);
  }
  fail2ban.bans = byAddress(fail2ban.bans);
  fail2ban.count = fail2ban.bans.length;

  const srcs = [crowdsec, fail2ban].filter((s) => s.on);
  // Bans per hour, the last hour at the end.
  const hours = Array.from({ length: HOURS }, () => ({ crowdsec: 0, fail2ban: 0 }));
  for (const s of srcs) for (const a of s.came) hours[Math.min(HOURS - 1, Math.max(0, HOURS - 1 - Math.floor((now - a.at) / HOUR)))][s.key] += a.n;
  const known = srcs.some((s) => s.known);
  const recent = hours.at(-1);
  if (known || hourly !== null) fresh = Math.max(hourly ?? 0, recent.crowdsec) + recent.fail2ban;

  // The dated ones first, the most recent on top; the others keep the order of their source.
  const listed = [...crowdsec.bans, ...fail2ban.bans].map((b, i) => ({ ...b, target: targetOf(b.why), i })).sort((a, b) => (b.at ?? 0) - (a.at ?? 0) || a.i - b.i);
  // An address banned by both is told, and counted, once.
  const bans = byAddress(listed);
  const both = listed.length - bans.length;
  // The scenarios told with the same words are one line.
  const name = (k) => targetOf(k) ?? String(k || "").split("/").at(-1);
  return {
    gone: alive.length > 0 && !alive.some(Boolean),
    sources: srcs.map(({ key, count }) => ({ key, count })),
    total: crowdsec.count + fail2ban.count - both,
    fresh,
    hours: known ? hours : null,
    bans,
    // The addresses that are counted but not listed.
    hidden: Math.max(0, crowdsec.count - crowdsec.bans.length),
    targets: tally(scenarios.filter(([k, n]) => k && n > 0).map(([k, n]) => [name(k), n])),
    countries: tally(countries.filter(([, n]) => n > 0)),
    placed: sources.bans.length ? null : placed,
  };
};
