import { STORE } from "./config";

const TZ = "Africa/Harare";
const OPEN_MINUTES = 8 * 60;
const CLOSE_MINUTES = 20 * 60;
const SLOT_STEP = 15;

export type CollectionSlot = {
  iso: string;
  label: string;
  day: "today" | "tomorrow";
};

function harareParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(date);

  const pick = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "0";

  return {
    year: Number(pick("year")),
    month: Number(pick("month")),
    day: Number(pick("day")),
    hour: Number(pick("hour")),
    minute: Number(pick("minute")),
    weekday: pick("weekday"),
  };
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toIso(year: number, month: number, day: number, minutes: number) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00+02:00`;
}

function clockLabel(minutes: number) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const suffix = hour >= 12 ? "pm" : "am";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve}:${pad(minute)} ${suffix}`;
}

function addDays(year: number, month: number, day: number, extra: number) {
  const utc = Date.UTC(year, month - 1, day + extra);
  const next = new Date(utc);
  return {
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
  };
}

export function getCollectionSlots(now = new Date()): CollectionSlot[] {
  const current = harareParts(now);
  const nowMinutes = current.hour * 60 + current.minute;
  const earliest = nowMinutes + STORE.prepMinutes;
  const slots: CollectionSlot[] = [];

  const pushDay = (
    date: { year: number; month: number; day: number },
    fromMinutes: number,
    day: CollectionSlot["day"],
  ) => {
    const start = Math.max(OPEN_MINUTES, Math.ceil(fromMinutes / SLOT_STEP) * SLOT_STEP);
    for (let minutes = start; minutes <= CLOSE_MINUTES - SLOT_STEP; minutes += SLOT_STEP) {
      slots.push({
        iso: toIso(date.year, date.month, date.day, minutes),
        label: `${day === "today" ? "Today" : "Tomorrow"} · ${clockLabel(minutes)}`,
        day,
      });
    }
  };

  pushDay(current, earliest, "today");

  if (slots.length < 8) {
    const tomorrow = addDays(current.year, current.month, current.day, 1);
    pushDay(tomorrow, OPEN_MINUTES, "tomorrow");
  }

  return slots.slice(0, 16);
}

export function isValidSlot(iso: string, now = new Date()) {
  return getCollectionSlots(now).some((slot) => slot.iso === iso);
}

export function harareDayKey(date = new Date()) {
  const current = harareParts(date);
  return `${current.year}-${pad(current.month)}-${pad(current.day)}`;
}

export function clockNowLabel(date = new Date()) {
  const current = harareParts(date);
  return clockLabel(current.hour * 60 + current.minute);
}
