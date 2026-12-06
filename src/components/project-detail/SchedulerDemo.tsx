"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, ListTodo, Play, RotateCcw } from "lucide-react";
import {
  AGENT_BATCHES,
  CATEGORY_META,
  START_CLOCK,
  TODAY,
  WEEK,
  fmtDate,
  fmtTime,
  initialTasks,
  placeAgentTask,
  type Status,
  type Task,
} from "./scheduler/schedulerData";
import { CalendarScreen, DayScreen, TaskSheet } from "./scheduler/PhoneScreens";

/*
 * Interactive mock of the Personal Adaptive Scheduler's Expo app. Everything
 * runs in the browser on sample data: the "agent" replays what the real
 * Playwright + Claude agent does on its twice-daily systemd timer.
 */

type Toast = { id: number; title: string; body: string };
type LogLine = { id: number; text: string; tone?: "ok" | "warn" | "muted" };

const STEP_MS = 520;
const TOAST_MS = 4200;
const REMINDER_LEAD_MIN = 10;
const INITIAL_LAST_RUN = "last run 9:30 PM yesterday · ok · no changes";

export default function SchedulerDemo() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [view, setView] = useState<"day" | "calendar">("day");
  const [date, setDate] = useState(TODAY);
  const [openId, setOpenId] = useState<string | null>(null);
  const [clock, setClock] = useState(START_CLOCK);
  const [runs, setRuns] = useState(0);
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [highlight, setHighlight] = useState<Set<string>>(new Set());
  const [lastRun, setLastRun] = useState(INITIAL_LAST_RUN);
  const timers = useRef<number[]>([]);
  const ids = useRef(0);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const showToast = useCallback(
    (title: string, body: string) => {
      const id = ++ids.current;
      setToast({ id, title, body });
      later(() => setToast((t) => (t?.id === id ? null : t)), TOAST_MS);
    },
    [later],
  );

  const runAgent = () => {
    const batch = AGENT_BATCHES[runs];
    if (!batch || running) return;
    setRunning(true);

    // Place against the current schedule, the same way run_agent.py does.
    const placed: Task[] = [];
    for (const item of batch.items) placed.push(placeAgentTask([...tasks, ...placed], item));

    const notesDay = batch.kind === "morning" ? WEEK[WEEK.indexOf(TODAY) - 1] : TODAY;
    const skippedWithNotes = tasks.filter((t) => t.date === notesDay && t.status === "skipped" && t.note);
    const userNotes = tasks.filter((t) => t.date === notesDay && t.note).length;

    const lines: Omit<LogLine, "id">[] = [
      { text: `[${batch.label}] systemd timer → python -m agent.run_agent --kind ${batch.kind}`, tone: "muted" },
      { text: "Playwright: headless Chromium, reusing the saved Canvas session ✓" },
      { text: `Scraped Canvas calendar + dashboard text (${batch.items.length} items not yet scheduled)` },
      { text: `Claude: parse_canvas_content with ${userNotes} completion note(s) from ${fmtDate(notesDay)}` },
      ...placed.map((t) => ({
        text:
          `+ ${t.title} → ${fmtDate(t.date)} ${fmtTime(t.start)}–${fmtTime(t.end)}` +
          (t.flag === "trimmed" ? "  (trimmed to fit around a higher-priority block)" : "") +
          (t.flag === "conflict" ? "  (overlaps a class: kept and flagged)" : ""),
        tone: t.flag === "conflict" ? ("warn" as const) : ("ok" as const),
      })),
      skippedWithNotes.length
        ? {
            text: `reschedule_notes: "${skippedWithNotes[0].title} skipped: '${skippedWithNotes[0].note}'. Consider the 11 AM slot on Mon/Wed."`,
            tone: "warn" as const,
          }
        : { text: "reschedule_notes: [] (nothing in the notes worth changing)", tone: "muted" as const },
      { text: "Expo push sent: “Schedule updated” ✓", tone: "ok" },
    ];

    if (log.length) setLog((l) => [...l, { id: ++ids.current, text: "", tone: "muted" }]);
    lines.forEach((line, i) => later(() => setLog((l) => [...l, { ...line, id: ++ids.current }]), (i + 1) * STEP_MS));

    later(() => {
      setTasks((ts) => [...ts, ...placed]);
      setHighlight(new Set(placed.map((t) => t.id)));
      setDate(placed[0].date);
      setView("day");
      setOpenId(null);
      setRuns((r) => r + 1);
      setRunning(false);
      setLastRun(`last run ${batch.label.replace(" run", "")} · ok · ${placed.length} added`);
      const days = [...new Set(placed.map((t) => fmtDate(t.date).split(",")[0]))].join(" & ");
      showToast("Schedule updated", `${placed.length} new Canvas task${placed.length > 1 ? "s" : ""} added for ${days}`);
      later(() => setHighlight(new Set()), 2600);
    }, (lines.length + 1) * STEP_MS);
  };

  const remind = () => {
    const upcoming = tasks
      .filter((t) => t.date === TODAY && t.status === "pending" && t.category !== "sleep" && t.start > clock)
      .sort((a, b) => a.start - b.start)[0];
    if (!upcoming) {
      showToast("All done for today", "No more reminders until tomorrow’s 5:00 AM wake-up.");
      return;
    }
    setClock(upcoming.start - REMINDER_LEAD_MIN);
    setDate(TODAY);
    setView("day");
    showToast(
      `Up next in ${REMINDER_LEAD_MIN} min`,
      `${CATEGORY_META[upcoming.category].emoji} ${upcoming.title} at ${fmtTime(upcoming.start)}`,
    );
  };

  const save = (id: string, status: Status, note: string) => {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, status, note } : t)));
    setOpenId(null);
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTasks(initialTasks());
    setView("day");
    setDate(TODAY);
    setOpenId(null);
    setClock(START_CLOCK);
    setRuns(0);
    setRunning(false);
    setLog([]);
    setToast(null);
    setHighlight(new Set());
    setLastRun(INITIAL_LAST_RUN);
  };

  const open = tasks.find((t) => t.id === openId);
  const nextBatch = AGENT_BATCHES[runs];
  const added = new Set(tasks.filter((t) => t.source === "agent").map((t) => t.id.replace("agent-", "")));

  return (
    <div className="border border-border bg-surface p-6 md:p-8">
      <style>{`@keyframes schedPop{0%{transform:scale(.96);opacity:.2}60%{transform:scale(1.02);opacity:1}100%{transform:scale(1)}}
.sched-pop{animation:schedPop .45s ease-out}
@keyframes schedDrop{from{transform:translateY(-140%)}to{transform:translateY(0)}}
.sched-drop{animation:schedDrop .35s cubic-bezier(.2,.9,.3,1.2)}`}</style>
      <p className="text-xs text-accent tracking-[0.25em] uppercase mb-3 font-code">Interactive Demo</p>
      <h2 className="font-display text-2xl font-bold mb-3">Try the app with a sample week</h2>
      <p className="text-text-muted leading-[1.8] font-light mb-8 max-w-3xl">
        A browser mock of the Expo app, running on sample data with no real Canvas, Claude or server
        calls. Tap a task to mark it done or skipped and leave a completion note. Then press{" "}
        <span className="text-text">Run agent</span> to watch new Canvas coursework get folded into the
        fixed schedule, the way the real agent does at 3:30 AM and 9:30 PM. Placement follows the
        app&apos;s priority order: class, sleep, run, workout, coffee, then assignments.
      </p>

      <div className="flex flex-wrap gap-8 items-start justify-center lg:justify-start">
        <div className="relative w-full max-w-[330px] h-[680px] rounded-[46px] border-[10px] border-[#1c2027] bg-[#f8fafc] shadow-[0_20px_60px_rgba(0,0,0,0.5)] overflow-hidden flex-shrink-0">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-6 bg-[#1c2027] rounded-full z-30" />
          <div className="flex justify-between items-center px-6 pt-3 pb-1 text-[11px] font-semibold text-slate-900">
            <span>{fmtTime(clock).replace(/ [AP]M$/, "")}</span>
            <span className="tracking-tight">5G · 82%</span>
          </div>

          {toast && (
            <div
              key={toast.id}
              role="status"
              className="sched-drop absolute top-11 left-2 right-2 z-40 rounded-2xl bg-white/95 backdrop-blur shadow-lg border border-slate-200 px-3 py-2"
            >
              <p className="flex items-center gap-1.5 text-[10px] text-slate-500 uppercase tracking-wide m-0">
                <Bell size={11} /> Scheduler · now
              </p>
              <p className="text-[12px] font-semibold text-slate-900 m-0">{toast.title}</p>
              <p className="text-[11px] text-slate-600 leading-snug m-0">{toast.body}</p>
            </div>
          )}

          <div className="absolute top-9 bottom-14 left-0 right-0 overflow-hidden">
            {view === "day" ? (
              <DayScreen
                date={date}
                tasks={tasks}
                clock={clock}
                highlight={highlight}
                lastRun={lastRun}
                onDate={setDate}
                onOpen={setOpenId}
              />
            ) : (
              <CalendarScreen
                tasks={tasks}
                onPick={(d) => {
                  setDate(d);
                  setView("day");
                }}
              />
            )}
          </div>

          <nav className="absolute bottom-0 left-0 right-0 h-14 bg-white border-t border-slate-200 grid grid-cols-2">
            {(
              [
                ["day", "Day", ListTodo],
                ["calendar", "Calendar", CalendarDays],
              ] as const
            ).map(([v, label, Icon]) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`flex flex-col items-center justify-center text-[10px] gap-0.5 ${view === v ? "text-sky-600" : "text-slate-400"}`}
              >
                <Icon size={18} />
                {label}
              </button>
            ))}
          </nav>

          {open && <TaskSheet key={open.id} task={open} onClose={() => setOpenId(null)} onSave={save} />}
        </div>

        <div className="flex-1 min-w-[280px] flex flex-col gap-5">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={runAgent}
              disabled={!nextBatch || running}
              className="flex items-center gap-2 bg-accent text-bg px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Play size={14} />
              {running ? "Agent running…" : nextBatch ? `Run agent (${nextBatch.label})` : "Both runs done"}
            </button>
            <button
              type="button"
              onClick={remind}
              className="flex items-center gap-2 border border-accent-border-40 text-accent px-5 py-2.5 text-sm hover:border-accent"
            >
              <Bell size={14} />
              Next reminder
            </button>
            <button
              type="button"
              onClick={reset}
              className="flex items-center gap-2 border border-border text-text-muted px-4 py-2.5 text-sm hover:text-accent"
            >
              <RotateCcw size={14} />
              Reset
            </button>
          </div>

          <div className="border border-border bg-frame p-4">
            <p className="text-xs text-text-muted tracking-[0.1em] uppercase mb-3 font-code">Canvas (sample data)</p>
            <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
              {AGENT_BATCHES.flatMap((b, bi) =>
                b.items.map((it) => {
                  const isAdded = added.has(it.id);
                  const posted = bi <= runs;
                  return (
                    <li key={it.id} className={`flex items-start justify-between gap-3 text-sm ${posted ? "" : "opacity-35"}`}>
                      <span>
                        <span className="block text-text">{it.title}</span>
                        <span className="block text-xs text-text-muted font-code">
                          {it.course} · due {it.due}
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-code uppercase tracking-wide px-2 py-0.5 border flex-shrink-0 ${
                          isAdded
                            ? "text-emerald-400 border-emerald-400/40"
                            : posted
                              ? "text-amber-300 border-amber-300/40"
                              : "text-text-muted border-border"
                        }`}
                      >
                        {isAdded ? "scheduled" : posted ? "new" : "not posted yet"}
                      </span>
                    </li>
                  );
                }),
              )}
            </ul>
          </div>

          <div className="border border-border bg-[#05080b] p-4 min-h-[220px]">
            <p className="text-xs text-text-muted tracking-[0.1em] uppercase mb-3 font-code">Agent log</p>
            {log.length === 0 ? (
              <p className="text-xs text-text-muted font-code m-0">Press “Run agent” to start a run.</p>
            ) : (
              <div className="font-code text-[12px] leading-[1.7] flex flex-col" aria-live="polite">
                {log.map((l) => (
                  <span
                    key={l.id}
                    className={
                      l.tone === "ok"
                        ? "text-emerald-400"
                        : l.tone === "warn"
                          ? "text-amber-300"
                          : l.tone === "muted"
                            ? "text-text-muted"
                            : "text-[rgba(232,234,240,0.85)]"
                    }
                  >
                    {l.text || " "}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
