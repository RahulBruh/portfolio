"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { HOME_LISTING, PC_IP, PI_HOST, SUBMISSIONS, type CalorieEntry } from "./remoteData";

/* A scripted SSH session. Commands are matched against a small table; nothing is executed. */

type Line = { id: number; text: string; tone?: "prompt" | "ok" | "warn" | "muted" | "accent" };
type Out = Omit<Line, "id">[];

const SUGGESTIONS = ["help", "ls", "cd scheduler-app", "git status", "claude", "curl-status", "calories", "canvas-check"];

type Props = {
  connected: boolean;
  calories: CalorieEntry[];
  onCanvasCheck: () => void;
  onExit: () => void;
};

const BANNER: Out = [
  { text: `$ ssh rahul@${PC_IP}   # via Termius, routed through ${PI_HOST}`, tone: "muted" },
  { text: 'Authenticated with public key "iphone-termius" (ed25519)', tone: "ok" },
  { text: "Session: pty-bridge (C++ / Boost.Asio, ConPTY), 120×32" },
  { text: "Type help for the commands this demo understands.", tone: "muted" },
];

/** Mount with a fresh `key` per SSH session so state starts clean. */
export default function FakeTerminal({ connected, calories, onCanvasCheck, onExit }: Props) {
  const ids = useRef(BANNER.length);
  const [lines, setLines] = useState<Line[]>(() => (connected ? BANNER.map((b, i) => ({ ...b, id: i + 1 })) : []));
  const [input, setInput] = useState("");
  const [cwd, setCwd] = useState("~");
  const [history, setHistory] = useState<string[]>([]);
  const [hIndex, setHIndex] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const push = (out: Out) => setLines((l) => [...l, ...out.map((o) => ({ ...o, id: ++ids.current }))]);

  useEffect(() => {
    if (connected) field.current?.focus({ preventScroll: true });
  }, [connected]);

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines]);

  const run = (raw: string) => {
    const cmd = raw.trim();
    const prompt: Out = [{ text: `rahul@home-pc:${cwd}$ ${cmd}`, tone: "prompt" }];
    if (!cmd) return push(prompt);
    setHistory((h) => [cmd, ...h].slice(0, 30));
    setHIndex(-1);
    const [name, ...args] = cmd.split(/\s+/);
    const inRepo = cwd !== "~";

    const table: Record<string, () => Out> = {
      help: () => [
        { text: "ls, cd <dir>, pwd, whoami, uptime, git status, claude," },
        { text: "curl-status (ask the Pi if the PC is awake), calories (GET /calories)," },
        { text: "canvas-check (submission check), clear, exit" },
      ],
      ls: () => [{ text: inRepo ? "README.md  backend/  mobile/  PLAN.md" : HOME_LISTING.join("  "), tone: "accent" }],
      pwd: () => [{ text: cwd === "~" ? "/home/rahul" : `/home/rahul/${cwd.slice(2)}` }],
      whoami: () => [{ text: "rahul" }],
      uptime: () => [{ text: " 17:12:04 up 0 min,  1 user,  load average: 0.41, 0.12, 0.04" }],
      cd: () => {
        const dir = (args[0] ?? "").replace(/\/$/, "");
        if (!dir || dir === "~" || dir === "..") {
          setCwd("~");
          return [];
        }
        if (cwd === "~" && HOME_LISTING.includes(`${dir}/`)) {
          setCwd(`~/${dir}`);
          return [];
        }
        return [{ text: `cd: ${dir}: No such file or directory`, tone: "warn" }];
      },
      git: () => {
        if (args[0] !== "status") return [{ text: "This demo only knows `git status`.", tone: "muted" }];
        if (!inRepo) return [{ text: "fatal: not a git repository (try: cd scheduler-app)", tone: "warn" }];
        return [
          { text: "On branch main" },
          { text: "Your branch is up to date with 'origin/main'." },
          { text: "Changes not staged for commit:" },
          { text: "        modified:   backend/agent/scheduler.py", tone: "warn" },
        ];
      },
      claude: () => [
        { text: `✻ Claude Code · ${cwd === "~" ? "/home/rahul" : cwd}`, tone: "accent" },
        { text: "> Ready. (demo) This is where Claude Code runs on the home PC, driven from the phone.", tone: "muted" },
      ],
      "curl-status": () => [
        { text: `GET https://${PI_HOST}:8000/status   X-API-Key: ••••••••`, tone: "muted" },
        { text: `{"awake": true, "ip": "${PC_IP}"}`, tone: "ok" },
      ],
      calories: () => [
        { text: `GET https://${PI_HOST}:8000/calories?start=2026-12-08T00:00:00Z`, tone: "muted" },
        ...calories.map((c) => ({ text: `  ${c.time}  ${String(c.kcal).padStart(4)} kcal  ${c.source}` })),
        { text: `  total ${calories.reduce((s, c) => s + c.kcal, 0)} kcal`, tone: "ok" },
      ],
      "canvas-check": () => {
        onCanvasCheck();
        return [
          { text: `Checking ${SUBMISSIONS.length} assignments due this week on Canvas…`, tone: "muted" },
          { text: "Results are in the Canvas panel →", tone: "ok" },
        ];
      },
      exit: () => {
        window.setTimeout(onExit, 300);
        return [{ text: `Connection to ${PC_IP} closed.`, tone: "muted" }];
      },
    };

    if (name === "clear") {
      setLines([]);
      return;
    }
    const handler = table[name];
    push([...prompt, ...(handler ? handler() : [{ text: `${name}: command not found (try help)`, tone: "warn" as const }])]);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      run(input);
      setInput("");
    } else if (e.key === "ArrowUp" && history.length) {
      e.preventDefault();
      const i = Math.min(hIndex + 1, history.length - 1);
      setHIndex(i);
      setInput(history[i]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const i = hIndex - 1;
      setHIndex(Math.max(i, -1));
      setInput(i >= 0 ? history[i] : "");
    }
  };

  const tone = (t?: Line["tone"]) =>
    t === "prompt"
      ? "text-text"
      : t === "ok"
        ? "text-emerald-400"
        : t === "warn"
          ? "text-amber-300"
          : t === "muted"
            ? "text-text-muted"
            : t === "accent"
              ? "text-accent"
              : "text-[rgba(232,234,240,0.8)]";

  return (
    <div className="border border-border bg-[#05080b] flex flex-col">
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-border">
        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-2 text-[11px] text-text-muted font-code">
          {connected ? `Termius · rahul@home-pc (${PC_IP})` : "Termius · disconnected"}
        </span>
      </div>
      <div
        ref={box}
        className="h-[300px] overflow-y-auto p-3 font-code text-[12px] leading-[1.65] cursor-text"
        onClick={() => field.current?.focus({ preventScroll: true })}
      >
        {!connected ? (
          <p className="text-text-muted m-0">No session. Wake the PC, then press “Open Termius”.</p>
        ) : (
          <>
            {lines.map((l) => (
              <div key={l.id} className={`whitespace-pre-wrap break-words ${tone(l.tone)}`}>
                {l.text}
              </div>
            ))}
            <div className="flex">
              <span className="text-emerald-400 whitespace-pre">rahul@home-pc:{cwd}$ </span>
              <input
                ref={field}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKey}
                aria-label="Terminal input"
                spellCheck={false}
                autoComplete="off"
                className="flex-1 min-w-0 bg-transparent outline-none border-0 text-text font-code text-[12px] p-0"
                style={{ outline: "none", boxShadow: "none" }}
              />
            </div>
          </>
        )}
      </div>
      {connected && (
        <div className="flex flex-wrap gap-1.5 px-3 py-2 border-t border-border">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => run(s)}
              className="text-[11px] font-code px-2 py-0.5 border border-border text-text-muted hover:text-accent hover:border-accent-border-40"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

