import assert from "node:assert/strict";
import { test } from "node:test";
import { mockHass, NOW } from "../scripts/screenshots/mock.mjs";
import { load } from "./load.mjs";

const mc = load(["sourcesOf", "readBans", "arrivals", "parseLeft", "targetOf", "ensureHistory", "store", "STRINGS", "sceneSvg", "sceneStyle", "IntrusionCard", "IntrusionMiniCard", "IntrusionMiniCardEditor"]);
const plain = (x) => JSON.parse(JSON.stringify(x));

const card = (Cls, config = {}, hass = mockHass()) => {
  const el = new Cls();
  el._now = () => NOW;
  el._config = { type: "custom:x", ...config };
  el._hass = hass;
  el._update = () => {};
  return el;
};
const render = (el) => {
  el._collect();
  return el._render();
};
const text = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const click = (el, action, arg = "") => el._click({ composedPath: () => [{ dataset: { action, arg } }], detail: 1 });
// A card whose histories have come.
const ready = async (Cls, config, hass = mockHass()) => {
  const el = card(Cls, config, hass);
  mc.store.data.clear();
  el._collect();
  const { decisions, bans, jails } = el._sources;
  const counts = [...decisions, ...bans].map((s) => s.active);
  if (counts.length) await mc.ensureHistory(hass, counts, NOW, false);
  if (jails.length) await mc.ensureHistory(hass, jails.map((s) => s.active), NOW, true);
  el._collect();
  return el;
};

test("the sensors are found: two shapes of CrowdSec, Fail2ban out of the registry, nothing else", () => {
  const keys = (source) => plain(mc.sourcesOf(mockHass({ source })));
  const both = keys("both");
  assert.deepEqual(both.decisions, [{ active: "sensor.crowdsec_active_decisions" }]);
  assert.deepEqual(both.jails.map((j) => j.active), ["sensor.fail2ban_sshd", "sensor.fail2ban_ha_login", "sensor.fail2ban_nginx_http_auth"]);
  assert.deepEqual(keys("bans"), { decisions: [], jails: [], bans: [{ active: "sensor.crowdsec_active_bans", alerts: "sensor.crowdsec_alerts_24h", hour: "sensor.crowdsec_bans_last_hour", last: "sensor.crowdsec_last_ban" }] });
  const hass = mockHass();
  hass.entities["sensor.other_active_decisions"] = { entity_id: "sensor.other_active_decisions", platform: "other" };
  assert.equal(mc.sourcesOf(hass).decisions.length, 1);
});

test("the time left, as CrowdSec writes it", () => {
  assert.equal(mc.parseLeft("3h58m52.5s"), 14332500);
  assert.equal(mc.parseLeft("14m9s"), 849000);
  assert.equal(mc.parseLeft("350ms"), 350);
  assert.equal(mc.parseLeft("-3m2s"), 0);
  for (const v of ["", undefined, "soon", "4 hours", "12"]) assert.equal(mc.parseLeft(v), null);
});

test("what they were after, from the scenario or the jail", () => {
  const cases = {
    "crowdsecurity/ssh-slow-bf": "ssh", sshd: "ssh", "crowdsecurity/home-assistant-bf": "home", "home-assistant": "home", "crowdsecurity/http-probing": "web", "crowdsecurity/http-cve-2021-41773": "web", "crowdsecurity/vpatch-CVE-2017-9841": "web",
    "LePresidente/http-generic-403-bf": "login", "nginx-http-auth": "login", "crowdsecurity/http-bf-wordpress_bf": "wordpress", postfix: "mail", "crowdsecurity/mysql-bf": "database", "crowdsecurity/iptables-scan-multi_ports": "scan",
    recidive: "again", "manual 'ban' from 'cscli'": "manual", "acme/odd": null,
  };
  for (const [k, v] of Object.entries(cases)) assert.equal(mc.targetOf(k), v, k);
  assert.equal(mc.targetOf(undefined), null);
});

test("bans are seen in a history: new addresses of a list, else a count that grows", () => {
  const list = [{ at: 1, list: ["a", "b"] }, { at: 2, list: ["b", "c"] }, { at: 3, state: "unavailable" }, { at: 4, list: ["b", "c"] }, { at: 5, list: ["b"] }];
  assert.deepEqual(plain(mc.arrivals(list)), [{ at: 2, n: 1, keys: ["c"] }]);
  const count = [{ at: 1, state: "5" }, { at: 2, state: "7" }, { at: 3, state: "unknown" }, { at: 4, state: "6" }, { at: 5, state: "7" }];
  assert.deepEqual(plain(mc.arrivals(count).map((a) => [a.at, a.n])), [[2, 2], [5, 1]]);
  assert.deepEqual(plain(mc.arrivals(null)), []);
});

test("both sources: the figures, the hours, the last banned in the order of time", async () => {
  const d = (await ready(mc.IntrusionCard))._data;
  assert.deepEqual(plain(d.sources), [{ key: "crowdsec", count: 61 }, { key: "fail2ban", count: 26 }]);
  assert.equal(d.fresh, 12);
  assert.deepEqual(plain(d.hours.at(-1)), { crowdsec: 9, fail2ban: 3 });
  assert.deepEqual(plain(d.hours[12]), { crowdsec: 4, fail2ban: 0 });
  assert.equal(d.hours.reduce((s, h) => s + h.crowdsec, 0), 38);
  assert.equal(new Set(d.bans.map((b) => b.ip)).size, d.bans.length);
  assert.equal(d.bans.length, d.total);
  assert.deepEqual(plain(d.bans[0]), { ...plain(d.bans[0]), ip: "203.0.113.42", target: "ssh", country: "NL", src: "crowdsec", left: 232 * 60000 });
  for (let i = 1; i < d.bans.length; i++) assert.ok((d.bans[i - 1].at ?? 0) >= (d.bans[i].at ?? 0));
});

test("the time left goes on after the sensor was read, two decisions on an address are one line", () => {
  const hass = mockHass({ source: "crowdsec" });
  const st = hass.states["sensor.crowdsec_active_decisions"];
  st.attributes.decisions = [{ id: 1, value: "192.0.2.1", scenario: "a/ssh-bf", duration: "3h0m0s" }, { id: 2, value: "192.0.2.1", scenario: "a/http-probing", duration: "1h0m0s" }];
  st.last_updated = new Date(NOW - 60000).toISOString();
  const d = mc.readBans(hass, mc.sourcesOf(hass), NOW);
  assert.equal(d.bans.length, 1);
  assert.equal(d.total, 1);
  assert.deepEqual([d.bans[0].target, d.bans[0].left], ["web", 179 * 60000]);
});

test("ten addresses and figures: the hour from its sensor, the rest told as not listed", async () => {
  const el = await ready(mc.IntrusionCard, {}, mockHass({ source: "bans", history: false }));
  const d = el._data;
  assert.deepEqual([d.total, d.fresh, d.bans.length, d.hidden, d.hours], [61, 9, 10, 51, null]);
  assert.ok(text(el._render()).includes("57 other addresses"));
  click(el, "rest");
  const said = text(el._render());
  assert.ok(said.includes("51 more that the integration does not list"), said);
  assert.ok(!said.includes("time left"));
  click(el, "fold", "countries");
  assert.match(text(el._render()), /Where they come from alerts of the last 24 h/);
});

test("the full card says it all", async () => {
  const el = await ready(mc.IntrusionCard);
  const said = text(el._render());
  for (const s of ["12 banned in 1 h", "85 addresses blocked", "12 new in 1 h", "61 CrowdSec", "26 Fail2ban", "Banned per hour", "203.0.113.42 SSH passwords CrowdSec 3 h 52 min", "81 other addresses", "Mostly: SSH passwords", "Netherlands, United States"]) assert.ok(said.includes(s), `${s} in ${said}`);
  assert.equal(el._level(), "alert");
  click(el, "rest");
  assert.equal((el._render().match(/class="ban"/g) || []).length, 44);
  click(el, "rest");
  assert.equal((el._render().match(/class="ban"/g) || []).length, 84);
  click(el, "rest");
  assert.match(text(el._render()), /Show fewer/);
  click(el, "less");
  assert.equal((el._render().match(/class="ban"/g) || []).length, 4);
});

test("calm, and the number of bans that makes an attack", async () => {
  const calm = await ready(mc.IntrusionCard, {}, mockHass({ state: "calm" }));
  assert.match(text(calm._render()), /Intrusions Calm/);
  assert.equal(calm._scene(), "calm");
  const high = await ready(mc.IntrusionCard, { attack_from: 20 });
  assert.equal(high._level(), "ok");
  assert.match(text(high._render()), /12 banned in 1 h/);
});

test("without a history the card does not say it is calm", async () => {
  const el = await ready(mc.IntrusionCard, {}, mockHass({ history: false }));
  assert.equal(el._data.fresh, null);
  const said = text(el._render());
  assert.doesNotMatch(said, /Calm|new in 1 h|Banned per hour/);
  assert.match(said, /Intrusions 85 addresses blocked/);
});

test("nobody banned, no source, sources that do not answer", async () => {
  assert.match(text((await ready(mc.IntrusionCard, {}, mockHass({ state: "empty" })))._render()), /No address is blocked/);
  assert.match(text(render(card(mc.IntrusionCard, {}, { ...mockHass(), states: {}, entities: {} }))), /No source found/);
  assert.match(text(render(card(mc.IntrusionCard, {}, mockHass({ state: "off", source: "crowdsec" })))), /Offline .*do not answer/);
  // Fail2ban, known before it went away.
  const el = await ready(mc.IntrusionCard, {}, mockHass({ source: "fail2ban" }));
  el._hass = mockHass({ source: "fail2ban", state: "off" });
  assert.match(text(render(el)), /Offline/);
});

test("the mini card: what the attack is after, nothing when it is calm", async () => {
  assert.match(text((await ready(mc.IntrusionMiniCard))._render()), /SSH passwords \d in 1 h/);
  assert.doesNotMatch((await ready(mc.IntrusionMiniCard, {}, mockHass({ state: "calm" })))._render(), /class="row one/);
});

test("the histories: the counts without their attributes, the addresses of Fail2ban with them", async () => {
  const calls = [];
  await ready(mc.IntrusionCard, {}, mockHass({ calls }));
  const asked = calls.filter((c) => c.type === "history/history_during_period");
  assert.deepEqual(plain(asked.map((c) => [c.entity_ids.length, c.no_attributes])), [[1, true], [3, false]]);
});

test("what comes from outside is escaped", async () => {
  const hass = mockHass({ source: "crowdsec" });
  Object.assign(hass.states["sensor.crowdsec_active_decisions"].attributes.decisions.at(-1), { value: "<img src=x>", scenario: "<b>odd", country: "<i" });
  const el = await ready(mc.IntrusionCard, { title: "<b>x" }, hass);
  click(el, "fold", "targets");
  assert.doesNotMatch(el._render(), /<img|<b>x|<b>odd|<i"/);
});

test("the scene: two states by day and by night, no id, no text to translate", () => {
  const all = [mc.sceneSvg("atk", false, { fresh: "+12" }), mc.sceneSvg("atk", true, { fresh: "+12" }), mc.sceneSvg("calm", false, { total: "74" }), mc.sceneSvg("calm", true, { total: "1,204" })];
  assert.equal(new Set(all).size, 4);
  for (const s of all) {
    assert.doesNotMatch(s, / id="|NaN|undefined/);
    assert.deepEqual([...s.matchAll(/<text[^>]*>([^<]+)/g)].map((m) => m[1]).filter((x) => !/^\+?[\d,]+$/.test(x)), []);
  }
  for (const state of ["atk", "calm"])
    for (const night of [false, true]) {
      const images = [...mc.sceneStyle(state, night).matchAll(/url\("data:image\/svg\+xml,([^"]+)"\)/g)].map((m) => decodeURIComponent(m[1]));
      assert.equal(images.length, 4);
      for (const svg of images) {
        assert.doesNotMatch(svg, /undefined|\[object/);
        const ids = new Set([...svg.matchAll(/ id='(\w+)'/g)].map((m) => m[1]));
        for (const [, id] of svg.matchAll(/url\(#(\w+)\)/g)) assert.ok(ids.has(id), id);
      }
    }
});

test("every language has every text, with the same placeholders", () => {
  const en = mc.STRINGS.en;
  const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, "");
  const vars = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  assert.equal(Object.keys(mc.STRINGS).length, 22);
  for (const [l, table] of Object.entries(mc.STRINGS)) {
    for (const k of Object.keys(en)) assert.ok(k in table, `${l}.${k}`);
    for (const [k, v] of Object.entries(table)) assert.equal(vars(v), vars(en[k] ?? en[`${base(k)}_other`]), `${l}.${k}`);
  }
});

test("the editor names every field", () => {
  const ed = new mc.IntrusionMiniCardEditor();
  ed.appendChild = () => {};
  ed._hass = mockHass();
  ed._config = { type: "custom:intrusion-mini-card" };
  ed._render();
  const fields = ed._form.schema.flatMap((x) => x.schema ?? [x]);
  for (const name of ["zoom", "attack_from", "show_bans"]) assert.ok(fields.some((s) => s.name === name), name);
  for (const s of fields) assert.notEqual(ed._form.computeLabel(s), s.name);
});
