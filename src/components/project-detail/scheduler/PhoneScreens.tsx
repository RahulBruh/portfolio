"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  CATEGORY_META,
  HISTORY,
  TODAY,
  WEEK,
  fmtDate,
  fmtTime,
  type Status,
  type Task,
} from "./schedulerData";

/* Screens inside the phone frame. Light theme, like the Expo app. */

type DayProps = {
  date: string;
  tasks: Task[];
  clock: number;
  highlight: Set<string>;
  lastRun: string;
  onDate: (date: string) => void;
  onOpen: (id: string) => void;
};

export function DayScreen({ date, tasks, clock, highlight, lastRun, onDate, onOpen }: DayProps) {
  const i = WEEK.indexOf(date);
  const day = tasks.filter((t) => t.date === date).sort((a, b) => a.start - b.start);
  const done = day.filter((t) => t.status === "done").length;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 pt-2 pb-1">
        <button
          type="button"
          aria-label="Previous day"
          disabled={i <= 0}
          onClick={() => onDate(WEEK[i - 1])}
          className="p-1 text-slate-500 disabled:opacity-30"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="text-center">
          <p className="text-[15px] font-semibold text-slate-900">
            {date === TODAY ? "Today" : fmtDate(date)}
          </p>
          <p className="text-[11px] text-slate-500">
            {fmtDate(date)} · {done}/{day.length} done
          </p>
        </div>
        <button
          type="button"
          aria-label="Next day"
          disabled={i >= WEEK.length - 1}
          onClick={() => onDate(WEEK[i + 1])}
          className="p-1 text-slate-500 disabled:opacity-30"
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <p className="mx-4 mb-2 text-[10px] text-slate-500 bg-slate-100 rounded-md px-2 py-1">
        Agent: {lastRun}
      </p>
      <ul className="flex-1 overflow-y-auto px-3 pb-3 m-0 list-none flex flex-col gap-1.5">
        {day.map((t) => {
          const meta = CATEGORY_META[t.category];
          const isNow = date === TODAY && t.start <= clock && clock < t.end && t.category !== "sleep";
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => onOpen(t.id)}
                className={`w-full text-left flex items-stretch gap-2 rounded-lg bg-white border px-2 py-1.5 transition-colors ${
                  highlight.has(t.id) ? "border-violet-400 bg-violet-50 sched-pop" : "border-slate-200"
                } ${isNow ? "ring-2 ring-sky-400" : ""}`}
              >
                <span className="w-[52px] flex-shrink-0 text-[10px] leading-tight text-slate-500 pt-0.5">
                  {fmtTime(t.start)}
                  {t.category !== "sleep" && (
                    <>
                      <br />
                      {fmtTime(t.end)}
                    </>
                  )}
                </span>
                <span className="w-1 rounded-full flex-shrink-0" style={{ background: meta.color }} />
                <span className="flex-1 min-w-0">
                  <span
                    className={`block text-[12px] leading-snug text-slate-900 ${
                      t.status !== "pending" ? "line-through text-slate-400" : ""
                    }`}
                  >
                    {meta.emoji} {t.title}
                  </span>
                  <span className="flex flex-wrap gap-1 mt-0.5">
                    {t.source === "agent" && <Chip color="#7c3aed">agent</Chip>}
                    {t.flag === "trimmed" && <Chip color="#d97706">trimmed</Chip>}
                    {t.flag === "conflict" && <Chip color="#dc2626">conflict</Chip>}
                    {t.note && <span className="text-[10px] text-slate-500 truncate">“{t.note}”</span>}
                  </span>
                </span>
                <StatusDot status={t.status} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Chip({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      className="text-[9px] uppercase tracking-wide rounded px-1 font-semibold"
      style={{ color, background: `${color}1a` }}
    >
      {children}
    </span>
  );
}

function StatusDot({ status }: { status: Status }) {
  if (status === "done") return <span className="text-emerald-600 text-sm self-center">✓</span>;
  if (status === "skipped") return <span className="text-slate-400 text-sm self-center">–</span>;
  return <span className="w-3 h-3 rounded-full border-2 border-slate-300 self-center flex-shrink-0" />;
}

const MONTH_LEAD = 1; // December 1, 2026 is a Tuesday (Monday-first grid)
const MONTH_DAYS = 31;

export function CalendarScreen({ tasks, onPick }: { tasks: Task[]; onPick: (date: string) => void }) {
  const cells: (number | null)[] = [
    ...Array<null>(MONTH_LEAD).fill(null),
    ...Array.from({ length: MONTH_DAYS }, (_, i) => i + 1),
  ];
  const todayNum = Number(TODAY.slice(-2));

  return (
    <div className="px-3 pt-2">
      <p className="text-[15px] font-semibold text-slate-900 text-center mb-2">December 2026</p>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-slate-400 mb-1">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((n, i) => {
          if (n === null) return <span key={i} />;
          const date = `2026-12-${String(n).padStart(2, "0")}`;
          const inWeek = WEEK.includes(date);
          const dayTasks = tasks.filter((t) => t.date === date);
          const summary = inWeek
            ? { total: dayTasks.length, done: dayTasks.filter((t) => t.status === "done").length }
            : HISTORY[n];
          const pct = summary ? summary.done / summary.total : 0;
          return (
            <button
              key={i}
              type="button"
              disabled={!inWeek}
              onClick={() => onPick(date)}
              className={`aspect-square rounded-md flex flex-col items-center justify-center text-[11px] ${
                n === todayNum ? "bg-sky-500 text-white" : inWeek ? "bg-white border border-slate-200 text-slate-800" : "text-slate-400"
              } ${inWeek ? "cursor-pointer" : "cursor-default"}`}
            >
              {n}
              {summary && (
                <span
                  className="mt-0.5 h-1 w-5 rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${n === todayNum ? "#fff" : "#059669"} ${pct * 100}%, ${
                      n === todayNum ? "rgba(255,255,255,0.35)" : "#e2e8f0"
                    } 0)`,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-slate-500 mt-3 leading-snug">
        Bars show tasks done per day. Tap a day this week to open its timeline.
      </p>
    </div>
  );
}

type SheetProps = {
  task: Task;
  onClose: () => void;
  onSave: (id: string, status: Status, note: string) => void;
};

export function TaskSheet({ task, onClose, onSave }: SheetProps) {
  const [status, setStatus] = useState<Status>(task.status);
  const [note, setNote] = useState(task.note);
  const meta = CATEGORY_META[task.category];

  return (
    <div className="absolute inset-0 z-20 bg-black/30 flex items-end" onClick={onClose}>
      <div
        className="w-full bg-white rounded-t-2xl p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={task.title}
      >
        <p className="text-[15px] font-semibold text-slate-900">
          {meta.emoji} {task.title}
        </p>
        <p className="text-[11px] text-slate-500 mb-3">
          {fmtDate(task.date)} · {fmtTime(task.start)}–{fmtTime(task.end)} · {task.source}
        </p>
        <div className="grid grid-cols-3 gap-1 mb-3">
          {(["done", "skipped", "pending"] as Status[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`text-[11px] py-1.5 rounded-md border capitalize ${
                status === s ? "bg-slate-900 text-white border-slate-900" : "border-slate-200 text-slate-600"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <label className="block text-[11px] text-slate-500 mb-1" htmlFor="sched-note">
          Completion note (the agent reads these)
        </label>
        <textarea
          id="sched-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="e.g. Only got halfway through, need another hour"
          className="w-full text-[12px] text-slate-800 border border-slate-200 rounded-md p-2 resize-none outline-none focus:border-sky-400"
        />
        <div className="flex gap-2 mt-3">
          <button type="button" onClick={onClose} className="flex-1 text-[12px] py-2 rounded-md border border-slate-200 text-slate-600">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(task.id, status, note.trim())}
            className="flex-1 text-[12px] py-2 rounded-md bg-sky-500 text-white font-medium"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
