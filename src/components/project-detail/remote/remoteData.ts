/*
 * Sample data for the Remote Dev & Personal Automation demo. Every address,
 * MAC, reading and assignment below is made up; the demo never contacts the
 * real Pi, PC, HealthKit or Canvas.
 */

export const PI_HOST = "pi-gateway.tailnet.example";
export const PC_IP = "100.64.0.12";
export const FAKE_MAC = "00:00:5E:00:53:01"; // documentation-range MAC
export const BROADCAST = "192.168.1.255";

/** Heart rate every 10 minutes from 6:00 AM, with a workout bump mid-morning. */
export const HEART_RATE: number[] = [
  62, 61, 64, 66, 63, 72, 88, 104, 128, 141, 146, 139, 132, 118, 97, 84, 78, 74, 71, 69, 70, 73, 76, 72,
  70, 68, 71, 74, 79, 75,
];
export const HR_START_MIN = 6 * 60;
export const HR_STEP_MIN = 10;

export type CalorieEntry = { time: string; kcal: number; source: string };

export const CALORIES: CalorieEntry[] = [
  { time: "06:52", kcal: 412, source: "Workout ended: Outdoor Run" },
  { time: "12:30", kcal: 186, source: "Shortcut: manual log" },
];

export const NEXT_CALORIE: CalorieEntry = { time: "17:05", kcal: 338, source: "Workout ended: Strength Training" };

export type Requirement = { text: string; met: boolean };
export type Submission = {
  id: string;
  course: string;
  title: string;
  due: string;
  submitted: boolean;
  file?: string;
  requirements: Requirement[];
};

export const SUBMISSIONS: Submission[] = [
  {
    id: "co-lab6",
    course: "Computer Org & Architecture",
    title: "Lab 6: Pipeline Hazards",
    due: "Mon 11:59 PM",
    submitted: true,
    file: "lab6_report.pdf",
    requirements: [
      { text: "5-stage pipeline diagram", met: true },
      { text: "Identify every data hazard in the trace", met: true },
      { text: "Forwarding vs. stall cycle-count table", met: true },
      { text: "CPI comparison graph", met: false },
      { text: "Name and section on page 1", met: true },
    ],
  },
  {
    id: "alg-hw5",
    course: "Design/Analysis of Algorithms",
    title: "HW 5: Greedy Algorithms",
    due: "Fri 11:59 PM",
    submitted: true,
    file: "hw5_greedy.pdf",
    requirements: [
      { text: "Problems 1–4 answered", met: true },
      { text: "Exchange-argument proof for problem 2", met: true },
      { text: "Runtime analysis for each algorithm", met: true },
    ],
  },
  {
    id: "la-ws12",
    course: "Intro to Linear Algebra",
    title: "Worksheet 12: Eigenvalues",
    due: "Wed 1:00 PM",
    submitted: false,
    requirements: [],
  },
];

export const HOME_LISTING = ["scheduler-app/", "wol-trigger/", "portfolio/", "rubiks-cube-solver/", "notes.md"];
