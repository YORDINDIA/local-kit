// Date helpers. All dates are handled in the host's local time unless a zone is given.
export function parseDate(value: string | number | undefined): Date {
  if (value === undefined || value === null || String(value).trim() === "") return new Date();
  if (typeof value === "number") return new Date(value < 1e12 ? value * 1000 : value);
  const text = String(value).trim();
  if (/^\d+$/u.test(text)) {
    const n = Number(text);
    return new Date(n < 1e12 ? n * 1000 : n);
  }
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date: ${text}`);
  return date;
}

export function isoWeek(date: Date): { week: number; year: number; isoDate: string } {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const year = target.getUTCFullYear();
  return { week, year, isoDate: `${year}-W${String(week).padStart(2, "0")}-${day}` };
}

export function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / 86400000);
}

export function diffCalendar(a: Date, b: Date): { days: number; weeks: number; months: number; years: number } {
  const ms = b.getTime() - a.getTime();
  const days = Math.floor(ms / 86400000);
  let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) months -= 1;
  let years = b.getFullYear() - a.getFullYear();
  if (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate())) years -= 1;
  return { days, weeks: Math.floor(days / 7), months, years };
}

export function addDays(date: Date, days: number): Date {
  const out = new Date(date);
  out.setDate(out.getDate() + days);
  return out;
}

export function workingDays(a: Date, b: Date, holidays: string[] = []): number {
  const holidaySet = new Set(holidays.map((h) => h.slice(0, 10)));
  let count = 0;
  const start = new Date(Math.min(a.getTime(), b.getTime()));
  const end = new Date(Math.max(a.getTime(), b.getTime()));
  while (start <= end) {
    const day = start.getDay();
    const key = start.toISOString().slice(0, 10);
    if (day !== 0 && day !== 6 && !holidaySet.has(key)) count += 1;
    start.setDate(start.getDate() + 1);
  }
  return count;
}

export function relativeTime(date: Date, now = new Date()): string {
  const delta = date.getTime() - now.getTime();
  const abs = Math.abs(delta);
  const units: Array<[number, string]> = [
    [31536000000, "year"], [2592000000, "month"], [604800000, "week"],
    [86400000, "day"], [3600000, "hour"], [60000, "minute"], [1000, "second"],
  ];
  for (const [size, name] of units) {
    if (abs >= size) {
      const n = Math.floor(abs / size);
      const word = n === 1 ? name : `${name}s`;
      return delta >= 0 ? `in ${n} ${word}` : `${n} ${word} ago`;
    }
  }
  return "just now";
}

export function formatDuration(ms: number, compact = false): string {
  if (!Number.isFinite(ms)) return "—";
  const sign = ms < 0 ? "-" : "";
  let t = Math.abs(Math.floor(ms));
  const days = Math.floor(t / 86400000); t -= days * 86400000;
  const hours = Math.floor(t / 3600000); t -= hours * 3600000;
  const minutes = Math.floor(t / 60000); t -= minutes * 60000;
  const seconds = Math.floor(t / 1000);
  const millis = Math.floor(ms % 1000);
  if (compact) {
    return [days && `${days}d`, hours && `${hours}h`, minutes && `${minutes}m`, seconds && `${seconds}s`].filter(Boolean).join(" ") || "0s";
  }
  return `${sign}${String(days ? days * 24 + hours : hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
}

export function parseDuration(text: string): number {
  let total = 0;
  const clock = text.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/u);
  if (clock) {
    return (Number(clock[1] ?? 0) * 3600 + Number(clock[2]) * 60 + Number(clock[3])) * 1000;
  }
  const re = /(-?\d*\.?\d+)\s*(d|days?|h|hrs?|hours?|m|mins?|minutes?|s|secs?|seconds?|ms)\b/giu;
  const factors: Record<string, number> = {
    d: 86400000, day: 86400000, days: 86400000,
    h: 3600000, hr: 3600000, hrs: 3600000, hour: 3600000, hours: 3600000,
    m: 60000, min: 60000, mins: 60000, minute: 60000, minutes: 60000,
    s: 1000, sec: 1000, secs: 1000, second: 1000, seconds: 1000, ms: 1,
  };
  let match: RegExpExecArray | null;
  let found = false;
  while ((match = re.exec(text)) !== null) {
    total += Number(match[1]) * (factors[match[2].toLowerCase()] ?? 0);
    found = true;
  }
  if (!found) throw new Error("Enter a duration such as 1h 30m or 01:30:00.");
  return total;
}

export function zonedTime(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en", { timeZone, dateStyle: "medium", timeStyle: "long" }).format(date);
  } catch {
    throw new Error(`Unknown time zone: ${timeZone}`);
  }
}
