// ---------------------------------------------------------------------------
// What the cards of a page share: the last 24 hours of the sensors
// ---------------------------------------------------------------------------

// Asked again after five minutes; the present state is added at the end by the card.
export const HISTORY_TTL = 5 * 60000;

export const store = {
  cards: new Set(),
  rev: 0,
  // entity id → { at, rows, pending }
  data: new Map(),
};

// The states of each sensor since a day, in one request for those not known yet. `lists`: with the addresses they list
// (Fail2ban: its state is the last address, not a count).
export const ensureHistory = async (hass, ids, now, lists) => {
  const missing = ids.filter((id) => {
    const d = store.data.get(id);
    return !d || (!d.pending && now - d.at >= HISTORY_TTL);
  });
  if (!missing.length) return;
  const keep = (id) => store.data.get(id)?.rows ?? null;
  for (const id of missing) store.data.set(id, { at: now, rows: keep(id), pending: true });
  let answer = null;
  try {
    answer = await hass.callWS({
      type: "history/history_during_period",
      // An hour more: the first row is only a start to compare with.
      start_time: new Date(now - 25 * 3600000).toISOString(),
      entity_ids: missing,
      minimal_response: !lists,
      no_attributes: !lists,
      significant_changes_only: false,
    });
  } catch (_e) {
    // No recorder: the card goes on without the day.
  }
  const row = (r) => ({ at: (r.lu ?? r.lc) * 1000, state: r.s, ...(lists ? { list: Array.isArray(r.a?.current_bans) ? r.a.current_bans : undefined } : {}) });
  for (const id of missing) store.data.set(id, { at: now, rows: answer?.[id]?.map(row) ?? keep(id), pending: false });
  store.rev++;
  for (const card of store.cards) card._dataChanged();
};

export const historyOf = (id) => store.data.get(id)?.rows ?? null;
