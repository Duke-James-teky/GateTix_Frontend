// There is no saved-events endpoint on the GateTix backend, so saved events
// live in this browser for the signed-in account. Events themselves always come
// from the API; only the bookmark ids and titles are stored locally.

const CHANGE_EVENT = "gatetix:saved-changed";

function storageKey(userId) {
  return `gatetix.savedEvents.${userId ?? "guest"}`;
}

export function readSavedEvents(userId) {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id) : [];
  } catch {
    return [];
  }
}

export function writeSavedEvents(userId, events) {
  if (!userId) return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(events));
  } catch {
    /* storage can be full or disabled; the dashboard still works */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function isEventSaved(userId, eventId) {
  return readSavedEvents(userId).some((item) => Number(item.id) === Number(eventId));
}

export function toggleSavedEvent(userId, event) {
  if (!userId || !event?.id) return readSavedEvents(userId);
  const existing = readSavedEvents(userId);
  const without = existing.filter((item) => Number(item.id) !== Number(event.id));

  if (without.length !== existing.length) {
    writeSavedEvents(userId, without);
    return without;
  }

  const next = [
    {
      id: event.id,
      title: event.title || "GateTix event",
      starts_at: event.starts_at || null,
      venue: event.venue || null,
      city: event.city || null,
      poster_url: event.poster_url || null,
      savedAt: new Date().toISOString(),
    },
    ...existing,
  ];
  writeSavedEvents(userId, next);
  return next;
}

export function removeSavedEvent(userId, eventId) {
  const next = readSavedEvents(userId).filter((item) => Number(item.id) !== Number(eventId));
  writeSavedEvents(userId, next);
  return next;
}
