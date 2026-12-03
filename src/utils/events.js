import { eventService } from "../services/gateTix";

/**
 * Load every page of published events for client-side search, sorting and
 * pagination. The backend caps a page at 100 results.
 */
export async function loadAllEvents(params = {}) {
  const first = await eventService.list({ ...params, page: 1, size: 100 });
  const pages = Math.min(first.pages || 1, 10);

  if (pages <= 1) return first;

  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, index) =>
      eventService.list({ ...params, page: index + 2, size: 100 }),
    ),
  );

  return {
    ...first,
    items: [...first.items, ...rest.flatMap((response) => response.items)],
  };
}

export function cityOptions(events) {
  return [...new Set(events.map((event) => event.city).filter(Boolean))].sort();
}
