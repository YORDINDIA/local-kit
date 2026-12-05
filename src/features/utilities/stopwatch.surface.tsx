import { useEffect, useRef, useState } from "react";
import { Flag, Pause, Play, RotateCcw, SkipForward, Timer, Volume2, VolumeX } from "lucide-react";
import type { FeatureSurface, FeatureSurfaceProps } from "../../core/ui-contract";
import { t as coreT } from "../../core/i18n";

type ClockMode = "stopwatch" | "timer" | "pomodoro";

function formatClock(ms: number, withCentis = false): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((clamped % 1000) / 10);
  const base = hrs > 0
    ? `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
    : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return withCentis ? `${base}.${String(centis).padStart(2, "0")}` : base;
}

function playChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
    window.setTimeout(() => { void ctx.close(); }, 1500);
  } catch {
    /* audio blocked */
  }
}

function initialClockMode(specId: string, presetMode?: unknown): ClockMode {
  const m = String(presetMode ?? specId);
  if (m === "timer") return "timer";
  if (m === "pomodoro" || m === "pomodoro-timer") return "pomodoro";
  return "stopwatch";
}

function StopwatchSurface({ spec, input, result, setInput, run, t: translate }: FeatureSurfaceProps) {
  const t = translate ?? ((key: string, vars?: Record<string, string | number>) => coreT(key, "en", vars));
  const [mode, setMode] = useState<ClockMode>(() => initialClockMode(spec.id, spec.preset?.mode));
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const swStartRef = useRef(0);

  // Countdown timer state
  const [timerMins, setTimerMins] = useState(5);
  const [timerSecs, setTimerSecs] = useState(0);
  const [timerRemaining, setTimerRemaining] = useState(5 * 60 * 1000);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerEndRef = useRef(0);

  // Pomodoro state
  const [focusMin, setFocusMin] = useState(25);
  const [shortMin, setShortMin] = useState(5);
  const [longMin, setLongMin] = useState(15);
  const [cycles, setCycles] = useState(4);
  const [pomoRound, setPomoRound] = useState(1);
  const [pomoPhase, setPomoPhase] = useState<"focus" | "short" | "long">("focus");
  const [pomoRemaining, setPomoRemaining] = useState(25 * 60 * 1000);
  const [pomoRunning, setPomoRunning] = useState(false);
  const pomoEndRef = useRef(0);

  useEffect(() => {
    setMode(initialClockMode(spec.id, spec.preset?.mode));
  }, [spec.id, spec.preset?.mode]);

  // Sync options to workspace
  useEffect(() => {
    if (mode === "stopwatch") {
      setInput({ options: { mode: "stopwatch", elapsedMs: Math.round(swElapsed), laps: laps.join(", ") } });
    } else if (mode === "timer") {
      setInput({ options: { mode: "timer", minutes: timerMins, seconds: timerSecs, alarm: soundEnabled } });
    } else {
      setInput({ options: { mode: "pomodoro", focus: focusMin, shortBreak: shortMin, longBreak: longMin, cycles } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, swElapsed, laps, timerMins, timerSecs, soundEnabled, focusMin, shortMin, longMin, cycles]);

  // Stopwatch interval
  useEffect(() => {
    if (!swRunning) return;
    swStartRef.current = performance.now() - swElapsed;
    const id = window.setInterval(() => {
      setSwElapsed(performance.now() - swStartRef.current);
    }, 33);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swRunning]);

  // Timer interval
  useEffect(() => {
    if (!timerRunning) return;
    timerEndRef.current = performance.now() + timerRemaining;
    const id = window.setInterval(() => {
      const rem = timerEndRef.current - performance.now();
      if (rem <= 0) {
        setTimerRemaining(0);
        setTimerRunning(false);
        if (soundEnabled) playChime();
      } else {
        setTimerRemaining(rem);
      }
    }, 100);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRunning, soundEnabled]);

  // Pomodoro interval
  useEffect(() => {
    if (!pomoRunning) return;
    pomoEndRef.current = performance.now() + pomoRemaining;
    const id = window.setInterval(() => {
      const rem = pomoEndRef.current - performance.now();
      if (rem <= 0) {
        if (soundEnabled) playChime();
        if (pomoPhase === "focus") {
          const nextPhase = pomoRound % cycles === 0 ? "long" : "short";
          const nextMs = (nextPhase === "long" ? longMin : shortMin) * 60 * 1000;
          setPomoPhase(nextPhase);
          setPomoRemaining(nextMs);
          pomoEndRef.current = performance.now() + nextMs;
        } else {
          const nextRound = pomoPhase === "long" ? 1 : pomoRound + 1;
          const nextMs = focusMin * 60 * 1000;
          setPomoRound(nextRound);
          setPomoPhase("focus");
          setPomoRemaining(nextMs);
          pomoEndRef.current = performance.now() + nextMs;
        }
      } else {
        setPomoRemaining(rem);
      }
    }, 200);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pomoRunning, pomoPhase, pomoRound, cycles, focusMin, shortMin, longMin, soundEnabled]);

  const applyTimerPreset = (m: number, s = 0) => {
    setTimerRunning(false);
    setTimerMins(m);
    setTimerSecs(s);
    setTimerRemaining((m * 60 + s) * 1000);
  };

  const skipPomoPhase = () => {
    setPomoRunning(false);
    if (pomoPhase === "focus") {
      const nextPhase = pomoRound % cycles === 0 ? "long" : "short";
      setPomoPhase(nextPhase);
      setPomoRemaining((nextPhase === "long" ? longMin : shortMin) * 60 * 1000);
    } else {
      setPomoRound(pomoPhase === "long" ? 1 : pomoRound + 1);
      setPomoPhase("focus");
      setPomoRemaining(focusMin * 60 * 1000);
    }
  };

  const lapIntervals = laps.map((lap, i) => lap - (laps[i - 1] ?? 0));
  const fastest = lapIntervals.length ? Math.min(...lapIntervals) : null;
  const slowest = lapIntervals.length > 1 ? Math.max(...lapIntervals) : null;

  const timerTotalMs = Math.max(1000, (timerMins * 60 + timerSecs) * 1000);
  const timerPct = Math.max(0, Math.min(100, (timerRemaining / timerTotalMs) * 100));

  const pomoTotalMs = Math.max(1000, (pomoPhase === "focus" ? focusMin : pomoPhase === "short" ? shortMin : longMin) * 60 * 1000);
  const pomoPct = Math.max(0, Math.min(100, (pomoRemaining / pomoTotalMs) * 100));

  return (
    <section className="feature-surface stopwatch-surface" data-qa="feature-stopwatch" aria-label={t("tool.stopwatch.studioLabel")}>
      <div className="pane" style={{ gap: 18 }}>
        <div className="pane__head" style={{ marginBottom: 0 }}>
          <div className="pane__tabs" style={{ marginBottom: 0, width: 320 }}>
            <button type="button" className={mode === "stopwatch" ? "is-active" : ""} onClick={() => setMode("stopwatch")}>{t("tool.stopwatch.modeStopwatch")}</button>
            <button type="button" className={mode === "timer" ? "is-active" : ""} onClick={() => setMode("timer")}>{t("tool.stopwatch.modeTimer")}</button>
            <button type="button" className={mode === "pomodoro" ? "is-active" : ""} onClick={() => setMode("pomodoro")}>{t("tool.stopwatch.modePomodoro")}</button>
          </div>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => setSoundEnabled((s) => !s)}>
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />} {soundEnabled ? t("tool.stopwatch.chimeOn") : t("tool.stopwatch.muted")}
          </button>
        </div>

        {mode === "stopwatch" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div className="card" style={{ padding: 28, textAlign: "center", background: "var(--inset)" }}>
              <div className="micro">{t("tool.stopwatch.elapsedTime")}</div>
              <div className="tnum" style={{ fontSize: "clamp(42px, 7vw, 68px)", fontWeight: 700, letterSpacing: "-0.03em", marginTop: 6 }}>
                {formatClock(swElapsed, true)}
              </div>
              <div className="pane__actions" style={{ justifyContent: "center", marginTop: 18 }}>
                <button type="button" className="btn btn--primary" onClick={() => setSwRunning((r) => !r)}>
                  {swRunning ? <><Pause size={15} /> {t("tool.stopwatch.pause")}</> : <><Play size={15} /> {t("tool.stopwatch.start")}</>}
                </button>
                <button type="button" className="btn btn--quiet" disabled={!swRunning && swElapsed === 0}
                  onClick={() => setLaps((prev) => [...prev, Math.round(swElapsed)])}>
                  <Flag size={14} /> {t("tool.stopwatch.lap")}
                </button>
                <button type="button" className="btn btn--quiet" onClick={() => { setSwRunning(false); setSwElapsed(0); setLaps([]); }}>
                  <RotateCcw size={14} /> {t("action.reset")}
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={run}>{t("tool.stopwatch.saveSummary")}</button>
              </div>
            </div>

            {laps.length > 0 && (
              <div className="preview preview--table card" style={{ maxHeight: 240 }}>
                <table>
                  <thead>
                    <tr>
                      <th>{t("tool.stopwatch.lap")}</th>
                      <th>{t("tool.stopwatch.split")}</th>
                      <th>{t("common.total")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...laps].reverse().map((lap, revIdx) => {
                      const idx = laps.length - 1 - revIdx;
                      const split = lapIntervals[idx];
                      return (
                        <tr key={idx}>
                          <td className="tnum">#{idx + 1}</td>
                          <td className="tnum" style={{ color: split === fastest ? "var(--success-ink)" : split === slowest ? "var(--danger-ink)" : undefined }}>
                            +{formatClock(split, true)}
                          </td>
                          <td className="tnum">{formatClock(lap, true)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {mode === "timer" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div className="card" style={{ padding: 28, textAlign: "center", background: "var(--inset)" }}>
              <div className="micro">{timerRemaining === 0 ? t("tool.stopwatch.timeIsUp") : t("tool.stopwatch.countdown")}</div>
              <div className="tnum" style={{ fontSize: "clamp(42px, 7vw, 68px)", fontWeight: 700, letterSpacing: "-0.03em", marginTop: 6 }}>
                {formatClock(timerRemaining)}
              </div>
              <div className="progress-track" style={{ maxWidth: 360, margin: "14px auto 0" }}>
                <div className="progress-fill" style={{ width: `${timerPct}%` }} />
              </div>
              <div className="pane__actions" style={{ justifyContent: "center", marginTop: 18 }}>
                <button type="button" className="btn btn--primary" disabled={timerRemaining === 0 && !timerRunning}
                  onClick={() => setTimerRunning((r) => !r)}>
                  {timerRunning ? <><Pause size={15} /> {t("tool.stopwatch.pause")}</> : <><Play size={15} /> {t("tool.stopwatch.start")}</>}
                </button>
                <button type="button" className="btn btn--quiet" onClick={() => applyTimerPreset(timerMins, timerSecs)}>
                  <RotateCcw size={14} /> {t("action.reset")}
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={run}>{t("tool.stopwatch.logTimer")}</button>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "end" }}>
              <label className="option-field" style={{ width: 110 }}>
                <span className="option-label">{t("tool.stopwatch.minutes")}</span>
                <input type="number" className="field tnum" min={0} max={999} value={timerMins}
                  onChange={(e) => applyTimerPreset(Math.max(0, Number(e.target.value) || 0), timerSecs)} />
              </label>
              <label className="option-field" style={{ width: 110 }}>
                <span className="option-label">{t("tool.stopwatch.seconds")}</span>
                <input type="number" className="field tnum" min={0} max={59} value={timerSecs}
                  onChange={(e) => applyTimerPreset(timerMins, Math.max(0, Math.min(59, Number(e.target.value) || 0)))} />
              </label>
              {[1, 3, 5, 10, 15, 25].map((m) => (
                <button key={m} type="button" className="chip" onClick={() => applyTimerPreset(m, 0)}>{m}m</button>
              ))}
            </div>
          </div>
        )}

        {mode === "pomodoro" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div className="card" style={{ padding: 28, textAlign: "center", background: "var(--inset)" }}>
              <div className="micro">
                {pomoPhase === "focus" ? t("tool.stopwatch.focusSession") : pomoPhase === "short" ? t("tool.stopwatch.shortBreak") : t("tool.stopwatch.longBreak")} · {t("tool.stopwatch.roundOf", { round: pomoRound, total: cycles })}
              </div>
              <div className="tnum" style={{ fontSize: "clamp(42px, 7vw, 68px)", fontWeight: 700, letterSpacing: "-0.03em", marginTop: 6 }}>
                {formatClock(pomoRemaining)}
              </div>
              <div className="progress-track" style={{ maxWidth: 360, margin: "14px auto 0" }}>
                <div className="progress-fill" style={{ width: `${pomoPct}%` }} />
              </div>
              <div className="pane__actions" style={{ justifyContent: "center", marginTop: 18 }}>
                <button type="button" className="btn btn--primary" onClick={() => setPomoRunning((r) => !r)}>
                  {pomoRunning ? <><Pause size={15} /> {t("tool.stopwatch.pause")}</> : <><Play size={15} /> {t("tool.stopwatch.start")}</>}
                </button>
                <button type="button" className="btn btn--quiet" onClick={skipPomoPhase}>
                  <SkipForward size={14} /> {t("tool.stopwatch.nextPhase")}
                </button>
                <button type="button" className="btn btn--quiet" onClick={() => {
                  setPomoRunning(false);
                  setPomoPhase("focus");
                  setPomoRound(1);
                  setPomoRemaining(focusMin * 60 * 1000);
                }}>
                  <RotateCcw size={14} /> {t("action.reset")}
                </button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={run}>
                  <Timer size={14} /> {t("tool.stopwatch.schedule")}
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 10 }}>
              <label className="option-field">
                <span className="option-label">{t("tool.stopwatch.focusMin")}</span>
                <input type="number" className="field tnum" min={1} max={120} value={focusMin}
                  onChange={(e) => {
                    const v = Math.max(1, Number(e.target.value) || 25);
                    setFocusMin(v);
                    if (!pomoRunning && pomoPhase === "focus") setPomoRemaining(v * 60 * 1000);
                  }} />
              </label>
              <label className="option-field">
                <span className="option-label">{t("tool.stopwatch.shortBreakMin")}</span>
                <input type="number" className="field tnum" min={1} max={60} value={shortMin}
                  onChange={(e) => setShortMin(Math.max(1, Number(e.target.value) || 5))} />
              </label>
              <label className="option-field">
                <span className="option-label">{t("tool.stopwatch.longBreakMin")}</span>
                <input type="number" className="field tnum" min={1} max={60} value={longMin}
                  onChange={(e) => setLongMin(Math.max(1, Number(e.target.value) || 15))} />
              </label>
              <label className="option-field">
                <span className="option-label">{t("tool.stopwatch.rounds")}</span>
                <input type="number" className="field tnum" min={1} max={12} value={cycles}
                  onChange={(e) => setCycles(Math.max(1, Number(e.target.value) || 4))} />
              </label>
            </div>
          </div>
        )}

        {result?.text && (
          <pre className="preview preview--text" style={{ maxHeight: 160 }}>
            {result.text}
          </pre>
        )}
      </div>
    </section>
  );
}

(StopwatchSurface as FeatureSurface).managesOptions = true;
export default StopwatchSurface;
