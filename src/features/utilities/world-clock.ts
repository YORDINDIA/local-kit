import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const now = new Date();
  const zones = list(o, "zones").length ? list(o, "zones") : ["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
  const clocks: Array<{ zone: string; time: string; offsetMinutes: number }> = [];
  for (const zone of zones) {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(now);
    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
    const asUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), get("hour"), get("minute"), get("second"));
    clocks.push({ zone, time: new Intl.DateTimeFormat("en", { timeZone: zone, weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now), offsetMinutes: Math.round((asUtc - now.getTime()) / 60000 / 60) * 60 });
  }
  return { generatedAt: now.toISOString(), clocks };
});
export default impl;
