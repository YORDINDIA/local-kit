import type { ToolImplementation } from "../../core/types";
import { computed, num, round, str, list, bool, numbersFromText } from "./helpers/core";


const impl: ToolImplementation = computed((o) => {
  const focus = num(o, "focus", 25); const shortBreak = num(o, "shortBreak", 5); const longBreak = num(o, "longBreak", 15);
  const cycles = Math.max(1, Math.min(20, Math.round(num(o, "cycles", 4))));
  const start = Date.now();
  let cursor = start;
  const sessions: Array<{ kind: string; minutes: number; startsAt: string; endsAt: string }> = [];
  for (let i = 1; i <= cycles; i += 1) {
    sessions.push({ kind: "focus", minutes: focus, startsAt: new Date(cursor).toISOString(), endsAt: new Date(cursor + focus * 60000).toISOString() });
    cursor += focus * 60000;
    const breakMinutes = i % cycles === 0 ? longBreak : shortBreak;
    sessions.push({ kind: i % cycles === 0 ? "long break" : "short break", minutes: breakMinutes, startsAt: new Date(cursor).toISOString(), endsAt: new Date(cursor + breakMinutes * 60000).toISOString() });
    cursor += breakMinutes * 60000;
  }
  return { focus, shortBreak, longBreak, cycles, totalMinutes: round((cursor - start) / 60000, 2), sessions };
});
export default impl;
