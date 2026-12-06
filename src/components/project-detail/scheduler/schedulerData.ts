/*
 * Sample data and scheduling logic for the Personal Adaptive Scheduler demo.
 * The fixed-schedule generator and agent placement are TypeScript ports of
 * backend/agent/scheduler.py in RahulBruh/scheduler-app. The Canvas items are
 * made up; nothing here talks to Canvas, Claude or a server.
 */

export type Category = "sleep" | "run" | "workout" | "class" | "coffee" | "assignment" | "custom";
export type Source = "fixed" | "agent" | "user";
export type Status = "pending" | "done" | "skipped";

export type Task = {
  id: string;
  date: string; // YYYY-MM-DD
  start: number; // minutes after midnight
  end: number;
  title: string;
  category: Category;
  source: Source;
  status: Status;
  note: string;
  flag?: "trimmed" | "conflict";
};

export type CanvasItem = {
  id: string;
  course: string;
  title: string;
  due: string;
  date: string;
  start: number;
  end: number;
};

export type AgentBatch = { kind: "morning" | "night"; label: string; items: CanvasItem[] };

// Colors and emoji match mobile/src/components/categoryMeta.ts in the app.
export const CATEGORY_META: Record<Category, { emoji: string; color: string }> = {
  sleep: { emoji: "🌙", color: "#6b7280" },
  run: { emoji: "🏃", color: "#059669" },
  workout: { emoji: "💪", color: "#dc2626" },
  class: { emoji: "📚", color: "#2563eb" },
  coffee: { emoji: "☕", color: "#92400e" },
  assignment: { emoji: "📝", color: "#7c3aed" },
  custom: { emoji: "•", color: "#374151" },
};

// Lower number wins when two tasks overlap: class > sleep > run > workout > coffee > assignment.
const PRIORITY: Record<Category, number> = {
  class: 0,
  sleep: 1,
  run: 2,
  workout: 3,
  coffee: 4,
  assignment: 5,
  custom: 5,
};

const hm = (h: number, m = 0) => h * 60 + m;

const MON_WED_CLASSES: [string, number, number][] = [
  ["CS3: Intro to Software", hm(12, 40), hm(14, 5)],
  ["Computer Org & Architecture", hm(14, 20), hm(15, 45)],
];
const TUE_THU_CLASSES: [string, number, number][] = [
  ["Design/Analysis of Algorithms", hm(9, 40), hm(11, 5)],
  ["Intro to Linear Algebra", hm(13), hm(14, 25)],
];

const WAKE = hm(5);
const SLEEP_TARGET_HOURS = 8;
const RUN_MINUTES = 30;
const WORKOUT_MINUTES = 60;
const WORKOUT_LATE_SLOT = hm(11);
const COFFEE_START = hm(7);
const COFFEE_LATEST_END = hm(10, 30);
const MARKER_MINUTES = 5;
const DAY_MINUTES = 24 * 60;

export const WEEK = [
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-12",
  "2026-12-13",
];
export const TODAY = "2026-12-08";
export const START_CLOCK = hm(8, 50);

/** Python-style weekday: Monday = 0. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return (new Date(y, m - 1, d).getDay() + 6) % 7;
}

export function fmtTime(min: number): string {
  const m = ((min % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const h = Math.floor(m / 60);
  const suffix = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m % 60).padStart(2, "0")} ${suffix}`;
}

export function fmtDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function classesFor(weekday: number) {
  if (weekday === 0 || weekday === 2) return MON_WED_CLASSES;
  if (weekday === 1 || weekday === 3) return TUE_THU_CLASSES;
  return [];
}

const overlaps = (aS: number, aE: number, bS: number, bE: number) => aS < bE && bS < aE;

/** Shrink [s, e) so it no longer overlaps [bS, bE). Mirrors scheduler._trim. */
function trim(s: number, e: number, bS: number, bE: number): [number, number] | null {
  if (s >= bS && e <= bE) return null;
  if (s < bS && bS < e && e <= bE) return [s, bS];
  if (bS <= s && s < bE && bE < e) return [bE, e];
  if (s < bS && e > bE) return [s, bS];
  return [s, e];
}

type Draft = Omit<Task, "id" | "status" | "note">;

export function generateFixedTasks(date: string): Draft[] {
  const weekday = weekdayOf(date);
  const tasks: Draft[] = [];

  const tryAdd = (title: string, start: number, end: number, category: Category) => {
    if (start >= end) return;
    // Wake up / Bedtime are markers: they never block or get trimmed.
    if (category === "sleep") {
      tasks.push({ date, start, end, title, category, source: "fixed" });
      return;
    }
    let s = start;
    let e = end;
    for (const ex of tasks) {
      if (ex.category === "sleep" || !overlaps(s, e, ex.start, ex.end)) continue;
      if (PRIORITY[category] <= PRIORITY[ex.category]) return;
      const t = trim(s, e, ex.start, ex.end);
      if (!t || t[0] >= t[1]) return;
      [s, e] = t;
    }
    tasks.push({ date, start: s, end: e, title, category, source: "fixed" });
  };

  const classes = classesFor(weekday);
  for (const [title, s, e] of classes) tryAdd(title, s, e, "class");

  const bedtime = WAKE - SLEEP_TARGET_HOURS * 60 + DAY_MINUTES;
  tryAdd("Wake up", WAKE, WAKE + MARKER_MINUTES, "sleep");
  tryAdd("Bedtime", bedtime, bedtime + MARKER_MINUTES, "sleep");
  tryAdd("Morning Run", WAKE, WAKE + RUN_MINUTES, "run");

  // Tue/Thu default to right after the run, since 11am would run into Algorithms.
  const workoutStart = weekday === 1 || weekday === 3 ? WAKE + RUN_MINUTES : WORKOUT_LATE_SLOT;
  tryAdd("Workout", workoutStart, workoutStart + WORKOUT_MINUTES, "workout");

  const coffeeEnd = classes.length ? Math.min(classes[0][1], COFFEE_LATEST_END) : COFFEE_LATEST_END;
  tryAdd("Coffee shop (study block)", COFFEE_START, coffeeEnd, "coffee");

  return tasks.sort((a, b) => a.start - b.start);
}

/** Fit an agent suggestion around the day's tasks. Mirrors scheduler.place_agent_task. */
export function placeAgentTask(existing: Task[], item: CanvasItem): Task {
  let s = item.start;
  let e = item.end;
  let flag: Task["flag"];
  for (const ex of existing) {
    if (ex.date !== item.date || ex.category === "sleep" || !overlaps(s, e, ex.start, ex.end)) continue;
    if (PRIORITY.assignment <= PRIORITY[ex.category]) {
      flag = "conflict";
      continue;
    }
    const t = trim(s, e, ex.start, ex.end);
    if (!t || t[0] >= t[1]) {
      flag = "conflict";
      continue;
    }
    if (t[0] !== s || t[1] !== e) flag = flag ?? "trimmed";
    [s, e] = t;
  }
  return {
    id: `agent-${item.id}`,
    date: item.date,
    start: s,
    end: e,
    title: item.title,
    category: "assignment",
    source: "agent",
    status: "pending",
    note: "",
    flag,
  };
}

const MONDAY_STATE: Record<string, [Status, string]> = {
  "Morning Run": ["done", "4.1 mi, easy pace."],
  Workout: ["skipped", "Slept through it, legs were dead from the run."],
};

export function initialTasks(): Task[] {
  const all: Task[] = [];
  for (const date of WEEK) {
    generateFixedTasks(date).forEach((t, i) => {
      let status: Status = "pending";
      let note = "";
      if (date < TODAY) {
        [status, note] = MONDAY_STATE[t.title] ?? ["done", ""];
      } else if (date === TODAY && t.end <= START_CLOCK) {
        status = "done";
      }
      all.push({ ...t, id: `${date}-${i}`, status, note });
    });
  }
  return all;
}

/** Earlier days of the month, for the calendar view. */
export const HISTORY: Record<number, { total: number; done: number }> = {
  1: { total: 8, done: 7 },
  2: { total: 9, done: 9 },
  3: { total: 8, done: 6 },
  4: { total: 9, done: 8 },
  5: { total: 5, done: 5 },
  6: { total: 6, done: 4 },
};

export const AGENT_BATCHES: AgentBatch[] = [
  {
    kind: "morning",
    label: "3:30 AM run",
    items: [
      {
        id: "alg-hw6",
        course: "Design/Analysis of Algorithms",
        title: "Algorithms HW 6: Dynamic Programming",
        due: "Thu Dec 10, 11:59 PM",
        date: "2026-12-08",
        start: hm(11),
        end: hm(12, 30),
      },
      {
        id: "la-quiz9",
        course: "Intro to Linear Algebra",
        title: "Prep: Linear Algebra Quiz 9",
        due: "Wed Dec 9, 1:00 PM",
        date: "2026-12-08",
        start: hm(14, 45),
        end: hm(15, 45),
      },
      {
        id: "cs3-p4",
        course: "CS3: Intro to Software",
        title: "CS3 Project 4: Milestone 2",
        due: "Fri Dec 11, 11:59 PM",
        date: "2026-12-09",
        start: hm(16),
        end: hm(18),
      },
    ],
  },
  {
    kind: "night",
    label: "9:30 PM run",
    items: [
      {
        id: "co-lab7",
        course: "Computer Org & Architecture",
        title: "Comp Org Lab 7: Cache Simulator",
        due: "Mon Dec 14, 11:59 PM",
        date: "2026-12-09",
        start: hm(11),
        end: hm(12, 30),
      },
      {
        id: "alg-disc15",
        course: "Design/Analysis of Algorithms",
        title: "Discussion post: Week 15",
        due: "Thu Dec 10, 9:40 AM",
        date: "2026-12-10",
        start: hm(9, 30),
        end: hm(10),
      },
    ],
  },
];
