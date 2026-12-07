import { format, formatDistanceToNowStrict, parseISO } from "date-fns";

const CURRENCY_DIGITS = {
  NGN: 2,
  USD: 2,
  GBP: 2,
  EUR: 2,
  GHS: 2,
  KES: 2,
  ZAR: 2,
  JPY: 0,
  KWD: 3,
};

export const SUPPORTED_CURRENCIES = ["NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR", "JPY", "KWD"];

export function currencyDigits(currency = "NGN") {
  return CURRENCY_DIGITS[String(currency).toUpperCase()] ?? 2;
}

/**
 * Format an integer amount in a currency's minor unit. The backend always
 * sends minor units; the browser never invents prices.
 */
export function formatMoney(amountMinor, currency = "NGN") {
  const code = String(currency || "NGN").toUpperCase();
  const digits = currencyDigits(code);
  const amount = Number(amountMinor || 0) / 10 ** digits;

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: code,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(digits)}`;
  }
}

export function formatMajorToMinor(value, currency = "NGN") {
  const digits = currencyDigits(currency);
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  return Math.round(numeric * 10 ** digits);
}

export function minorToMajorInput(amountMinor, currency = "NGN") {
  const digits = currencyDigits(currency);
  return (Number(amountMinor || 0) / 10 ** digits).toFixed(digits);
}

export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  try {
    return parseISO(String(value));
  } catch {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
}

const EVENT_TIME_ZONE = "Africa/Lagos";

function watFormat(date, options) {
  return new Intl.DateTimeFormat("en-NG", {
    timeZone: EVENT_TIME_ZONE,
    ...options,
  }).format(date);
}

function watYear(date) {
  return watFormat(date, { year: "numeric" });
}

export function formatEventDate(value) {
  const date = toDate(value);
  if (!date) return "Date to be announced";
  const sameYear = watYear(date) === watYear(new Date());
  return watFormat(date, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function formatEventDayPart(value) {
  const date = toDate(value);
  if (!date) return { day: "—", month: "TBA" };
  return {
    day: watFormat(date, { day: "2-digit" }),
    month: watFormat(date, { month: "short" }).toUpperCase(),
  };
}

export function formatDate(value) {
  const date = toDate(value);
  if (!date) return "—";
  return format(date, "d MMM yyyy");
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return "—";
  return format(date, "d MMM yyyy, HH:mm");
}

export function formatTime(value) {
  const date = toDate(value);
  if (!date) return "";
  return watFormat(date, { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function formatTimeRange(startValue, endValue) {
  const start = toDate(startValue);
  const end = toDate(endValue);
  if (!start) return "";
  if (!end) return formatTime(start);
  const sameDay =
    watFormat(start, { year: "numeric", month: "2-digit", day: "2-digit" }) ===
    watFormat(end, { year: "numeric", month: "2-digit", day: "2-digit" });
  if (sameDay) return `${formatTime(start)} – ${formatTime(end)}`;
  return `${watFormat(start, { day: "numeric", month: "short" })}, ${formatTime(start)} – ${watFormat(end, { day: "numeric", month: "short" })}, ${formatTime(end)}`;
}

export function formatRelative(value) {
  const date = toDate(value);
  if (!date) return "";
  return `${formatDistanceToNowStrict(date)} ago`.replace("0 seconds ago", "just now");
}

export function formatDateRange(startValue, endValue) {
  const start = toDate(startValue);
  const end = toDate(endValue);
  if (!start) return "Date to be announced";
  if (!end) return formatEventDate(startValue);
  const startDay = watFormat(start, { year: "numeric", month: "2-digit", day: "2-digit" });
  const endDay = watFormat(end, { year: "numeric", month: "2-digit", day: "2-digit" });
  if (startDay === endDay) return formatEventDate(startValue);
  return `${watFormat(start, { day: "numeric", month: "short" })} – ${watFormat(end, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** Local datetime value for <input type="datetime-local">. */
export function toDateTimeInput(value) {
  const date = toDate(value);
  if (!date) return "";
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

/** ISO string with timezone for the FastAPI AwareDatetime fields. */
export function toIsoFromInput(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function todayInput() {
  return format(new Date(), "yyyy-MM-dd");
}

export function statusLabel(status) {
  if (!status) return "Unknown";
  return String(status)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function isEventPast(startsAt, endsAt = null) {
  // A multi-day event remains current until its published end time has passed.
  // For older records without an end time, fall back to the start time.
  const date = toDate(endsAt || startsAt);
  return Boolean(date && date.getTime() < Date.now());
}

export function joinPlaces(...values) {
  const seen = new Set();
  return values
    .map((value) => String(value || "").trim())
    .filter((value) => {
      if (!value) return false;
      const key = value.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(", ");
}

export function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export const EVENT_CATEGORIES = [
  { value: "concerts", label: "Concerts and Music Events", icon: "Music2" },
  { value: "festivals", label: "Festivals and Carnivals", icon: "Sparkles" },
  { value: "conferences", label: "Conferences and Summits", icon: "Presentation" },
  { value: "workshops", label: "Workshops and Training", icon: "BookOpen" },
  { value: "seminars", label: "Seminars and Educational Programmes", icon: "GraduationCap" },
  { value: "parties", label: "Parties and Social Gatherings", icon: "PartyPopper" },
  { value: "sports", label: "Sports and Competitions", icon: "Trophy" },
  { value: "religious", label: "Religious Programmes", icon: "Church" },
  { value: "networking", label: "Networking and Business Events", icon: "BriefcaseBusiness" },
  { value: "exhibitions", label: "Exhibitions and Trade Fairs", icon: "Palette" },
  { value: "community", label: "Community and Charity Events", icon: "HeartHandshake" },
  { value: "culture", label: "Entertainment and Cultural Events", icon: "Drama" },
  { value: "campus", label: "School and Campus Events", icon: "GraduationCap" },
  { value: "other", label: "Other", icon: "CalendarDays" },
  { value: "music", label: "Music (legacy)", icon: "Music2" },
  { value: "nightlife", label: "Nightlife (legacy)", icon: "Sparkles" },
  { value: "business", label: "Business (legacy)", icon: "Briefcase" },
  { value: "technology", label: "Technology (legacy)", icon: "Cpu" },
  { value: "arts", label: "Arts and Culture (legacy)", icon: "Palette" },
  { value: "food", label: "Food and Drink (legacy)", icon: "Coffee" },
  { value: "education", label: "Education (legacy)", icon: "GraduationCap" },
];

export const EVENT_TYPES = [
  { value: "concerts_music", label: "Concerts and Music Events" },
  { value: "festivals_carnivals", label: "Festivals and Carnivals" },
  { value: "conferences_summits", label: "Conferences and Summits" },
  { value: "workshops_training", label: "Workshops and Training" },
  { value: "seminars_education", label: "Seminars and Educational Programmes" },
  { value: "parties_social", label: "Parties and Social Gatherings" },
  { value: "sports_competitions", label: "Sports and Competitions" },
  { value: "religious_programmes", label: "Religious Programmes" },
  { value: "networking_business", label: "Networking and Business Events" },
  { value: "exhibitions_trade_fairs", label: "Exhibitions and Trade Fairs" },
  { value: "community_charity", label: "Community and Charity Events" },
  { value: "entertainment_cultural", label: "Entertainment and Cultural Events" },
  { value: "school_campus", label: "School and Campus Events" },
  { value: "other", label: "Other" },
];

export function categoryLabel(value) {
  const found = EVENT_CATEGORIES.find((item) => item.value === String(value).toLowerCase());
  return found ? found.label : statusLabel(value);
}

export function todayDateTimeInput() {
  return format(new Date(), "yyyy-MM-dd'T'HH:mm");
}
