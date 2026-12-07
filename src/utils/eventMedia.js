/**
 * Event imagery helpers.
 *
 * Real organiser posters always win. When an event has no poster we use a
 * licensed Unsplash photograph that matches its category, so the platform
 * never renders a blank, text-only card. These fallbacks are *illustrative*
 * and are labelled as such in the UI — they are not presented as the
 * organiser's official artwork.
 */

const UNSPLASH = "https://images.unsplash.com";

function photo(id, width = 1200) {
  return `${UNSPLASH}/${id}?auto=format&fit=crop&w=${width}&q=75`;
}

const CATEGORY_IMAGES = {
  music: [
    "photo-1470229722913-7c0e2dbbafd3",
    "photo-1493225457124-a3eb161ffa5f",
    "photo-1501386761578-eac5c94b800a",
  ],
  nightlife: [
    "photo-1516450360452-9312f5e86fc7",
    "photo-1519671482749-fd09be7ccebf",
    "photo-1566737236500-c8ac43014a67",
  ],
  business: [
    "photo-1540575467063-178a50c2df87",
    "photo-1556761175-b413da4baf72",
    "photo-1515187029135-18ee286d815b",
  ],
  technology: [
    "photo-1504384308090-c894fdcc538d",
    "photo-1518770660439-4636190af475",
    "photo-1516321318423-f06f85e504b3",
  ],
  arts: [
    "photo-1513364776144-60967b0f800f",
    "photo-1489599849927-2ee91cede3ba",
    "photo-1529156069898-49953e39b3ac",
  ],
  sports: [
    "photo-1461896836934-ffe607ba8211",
    "photo-1574629810360-7efbbe195018",
    "photo-1552674605-db6ffd4facb5",
  ],
  food: [
    "photo-1555939594-58d7cb561ad1",
    "photo-1414235077428-338989a2e8c0",
    "photo-1504674900247-0877df9cc836",
  ],
  community: [
    "photo-1511632765486-a01980e01a18",
    "photo-1526976668912-1a811878dd37",
    "photo-1528605248644-14dd04022da1",
  ],
  education: [
    "photo-1523240795612-9a054b0db644",
    "photo-1524178232363-1fb2b075b655",
    "photo-1509062522246-3755977927d7",
  ],
  other: [
    "photo-1492684223066-81342ee5ff30",
    "photo-1505373877841-8d25f7d46678",
    "photo-1540039155733-5bb30b53aa14",
  ],
};

const CITY_IMAGES = {
  bonny: "photo-1507525428034-b723cf961d3e",
  "port harcourt": "photo-1514924013411-cbf25faa35bb",
  lagos: "photo-1560067174-c5a3a8f37060",
  abuja: "photo-1577948000111-9c970dfe3743",
  enugu: "photo-1516026672322-bc52d61a55d5",
  "benin city": "photo-1590523277543-a94d2e4eb00b",
};

function hash(value) {
  let result = 0;
  const text = String(value ?? "");
  for (let index = 0; index < text.length; index += 1) {
    result = (result * 31 + text.charCodeAt(index)) >>> 0;
  }
  return result;
}

export function categoryImage(category, seed = 0, width = 1200) {
  const list = CATEGORY_IMAGES[String(category || "").toLowerCase()] || CATEGORY_IMAGES.other;
  const index = Math.abs(Number(seed) || hash(category)) % list.length;
  return photo(list[index], width);
}

export function cityImage(city, width = 1200) {
  const id = CITY_IMAGES[String(city || "").toLowerCase()];
  return id ? photo(id, width) : categoryImage("other", hash(city), width);
}

/**
 * The best available image for an event, plus whether it is illustrative.
 * `width` may be 640 for cards or 1600 for detail heroes.
 */
export function eventImage(event, width = 1200) {
  if (event?.poster_url) {
    return {
      src: event.poster_url,
      illustrative: !event?.flyer_is_official,
    };
  }

  // Remote listing photos supplied by the curator are real event/venue photos
  // where a poster is not available; treat them as illustrative unless the
  // listing explicitly says the flyer is official.
  const illustrative = !event?.flyer_is_official;
  const seed = event?.id ?? event?.title;
  if (event?.image_url) {
    return { src: event.image_url, illustrative };
  }

  return {
    src: categoryImage(event?.category, seed, width),
    illustrative: true,
  };
}

export function eventAlt(event) {
  const base = `${event?.title || "Event"} at ${event?.venue || event?.city || "the venue"}`;
  const { illustrative } = eventImage(event);
  return illustrative ? `${base} — illustrative photo` : `${base} poster`;
}

export { photo as unsplashImage };
