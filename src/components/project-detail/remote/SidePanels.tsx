"use client";

import { Heart, Flame, FileCheck2 } from "lucide-react";
import { HEART_RATE, HR_START_MIN, HR_STEP_MIN, SUBMISSIONS, type CalorieEntry } from "./remoteData";

/* HealthKit and Canvas side panels for the remote-dev demo. Sample data only. */

const CHART_W = 300;
const CHART_H = 90;

function fmtClock(min: number) {
  const h = Math.floor(min / 60);
  return `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "a" : "p"}`;
}

export function HealthPanel({ calories, newest }: { calories: CalorieEntry[]; newest: string | null }) {
  const min = Math.min(...HEART_RATE);
  const max = Math.max(...HEART_RATE);
  const pad = 8;
  const x = (i: number) => (i / (HEART_RATE.length - 1)) * CHART_W;
  const y = (v: number) => pad + (1 - (v - min) / (max - min)) * (CHART_H - pad * 2);
  const path = HEART_RATE.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const total = calories.reduce((s, c) => s + c.kcal, 0);
  const lastMin = HR_START_MIN + (HEART_RATE.length - 1) * HR_STEP_MIN;

  return (
    <div className="border border-border bg-frame p-4">
      <p className="text-xs text-text-muted tracking-[0.1em] uppercase mb-3 font-code">Apple Watch · HealthKit (sample)</p>
      <div className="flex items-baseline gap-4 mb-2">
        <span className="flex items-center gap-1.5 text-text">
          <Heart size={14} className="text-rose-400" />
          <span className="text-xl font-semibold">{HEART_RATE[HEART_RATE.length - 1]}</span>
          <span className="text-xs text-text-muted">bpm now</span>
        </span>
        <span className="text-xs text-text-muted font-code">
          low {min} · peak {max}
        </span>
      </div>
      <svg viewBox={`0 0 ${CHART_W} ${CHART_H + 14}`} className="w-full h-auto" role="img" aria-label="Heart rate today">
        <path d={path} fill="none" stroke="#fb7185" strokeWidth="1.8" strokeLinejoin="round" />
        <text x="0" y={CHART_H + 12} fontSize="9" fill="#6b7585">
          {fmtClock(HR_START_MIN)}
        </text>
        <text x={CHART_W} y={CHART_H + 12} fontSize="9" fill="#6b7585" textAnchor="end">
          {fmtClock(lastMin)}
        </text>
      </svg>
      <div className="mt-3 border-t border-border pt-3">
        <p className="flex items-center gap-1.5 text-xs text-text-muted mb-2 font-code">
          <Flame size={12} className="text-amber-400" /> POST /calories log · {total} kcal today
        </p>
        <ul className="list-none m-0 p-0 flex flex-col gap-1 font-code text-[12px]">
          {calories.map((c) => (
            <li
              key={c.time}
              className={`flex justify-between gap-3 ${newest === c.time ? "text-emerald-400" : "text-[rgba(232,234,240,0.8)]"}`}
            >
              <span>
                {c.time} {c.source}
              </span>
              <span>{c.kcal}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** step = -1 before the check runs; otherwise the number of assignments revealed so far. */
export function CanvasPanel({ step, onRun }: { step: number; onRun: () => void }) {
  const running = step >= 0 && step < SUBMISSIONS.length;
  return (
    <div className="border border-border bg-frame p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="text-xs text-text-muted tracking-[0.1em] uppercase font-code m-0">Canvas submission check (sample)</p>
        <button
          type="button"
          onClick={onRun}
          disabled={running}
          className="text-xs border border-accent-border-40 text-accent px-3 py-1 hover:border-accent disabled:opacity-40 flex-shrink-0"
        >
          {running ? "Checking…" : step < 0 ? "Run check" : "Run again"}
        </button>
      </div>
      <ul className="list-none m-0 p-0 flex flex-col gap-3">
        {SUBMISSIONS.map((s, i) => {
          const revealed = step > i;
          const checking = step === i;
          const missing = s.requirements.filter((r) => !r.met);
          return (
            <li key={s.id} className="text-sm">
              <div className="flex items-start justify-between gap-3">
                <span>
                  <span className="block text-text">{s.title}</span>
                  <span className="block text-xs text-text-muted font-code">
                    {s.course} · due {s.due}
                  </span>
                </span>
                <span
                  className={`text-[10px] font-code uppercase tracking-wide px-2 py-0.5 border flex-shrink-0 ${
                    s.submitted ? "text-emerald-400 border-emerald-400/40" : "text-amber-300 border-amber-300/40"
                  }`}
                >
                  {s.submitted ? "submitted" : "not submitted"}
                </span>
              </div>
              {checking && (
                <p className="text-xs text-text-muted font-code mt-1 m-0">
                  {s.submitted ? `Fetching ${s.file}; Claude is comparing it with the instructions…` : "Checking status…"}
                </p>
              )}
              {revealed && !s.submitted && (
                <p className="text-xs text-amber-300 font-code mt-1 m-0">Nothing turned in yet. Reminder queued.</p>
              )}
              {revealed && s.submitted && (
                <div className="mt-1.5">
                  <p className={`flex items-center gap-1.5 text-xs font-code m-0 ${missing.length ? "text-amber-300" : "text-emerald-400"}`}>
                    <FileCheck2 size={12} />
                    {s.file}: {s.requirements.length - missing.length}/{s.requirements.length} requirements met
                  </p>
                  <ul className="list-none m-0 mt-1 p-0 pl-4 flex flex-col gap-0.5">
                    {s.requirements.map((r) => (
                      <li key={r.text} className={`text-xs ${r.met ? "text-text-muted" : "text-amber-300"}`}>
                        {r.met ? "✓" : "✗ missing:"} {r.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
