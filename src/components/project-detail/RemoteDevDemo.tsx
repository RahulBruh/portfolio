"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cpu, Flame, Monitor, Power, RotateCcw, Smartphone, SquareTerminal } from "lucide-react";
import FakeTerminal from "./remote/FakeTerminal";
import { CanvasPanel, HealthPanel } from "./remote/SidePanels";
import { BROADCAST, CALORIES, FAKE_MAC, NEXT_CALORIE, PC_IP, PI_HOST, SUBMISSIONS } from "./remote/remoteData";

/*
 * Simulated flow for the Remote Dev & Personal Automation System. An iOS
 * Shortcut asks the Raspberry Pi (wol-trigger, FastAPI) to send a Wake-on-LAN
 * magic packet, the PC wakes, and an SSH session opens in a scripted terminal.
 * Nothing here touches a network: every response is canned sample data.
 */

type Phase = "asleep" | "waking" | "awake";
type Link = "phone-pi" | "pi-pc" | null;
type LogLine = { id: number; from: string; text: string; tone?: "ok" | "warn" | "muted" };

const STEP_MS = 750;
const CHECK_STEP_MS = 1100;

export default function RemoteDevDemo() {
  const [phase, setPhase] = useState<Phase>("asleep");
  const [link, setLink] = useState<Link>(null);
  const [connected, setConnected] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const [calories, setCalories] = useState(CALORIES);
  const [newestCal, setNewestCal] = useState<string | null>(null);
  const [checkStep, setCheckStep] = useState(-1);
  const [session, setSession] = useState(0);
  const timers = useRef<number[]>([]);
  const ids = useRef(0);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const addLog = useCallback((from: string, text: string, tone?: LogLine["tone"]) => {
    setLog((l) => [...l.slice(-30), { id: ++ids.current, from, text, tone }]);
  }, []);

  const wake = () => {
    if (phase !== "asleep") return;
    setPhase("waking");
    const steps: [Link, string, string, LogLine["tone"]?][] = [
      ["phone-pi", "iPhone", `Shortcut “Wake PC” → POST https://${PI_HOST}:8000/wake  X-API-Key: ••••••••`],
      ["pi-pc", "Pi", `send_magic_packet: 6×FF + MAC×16 (102 bytes) → UDP ${BROADCAST}:9`],
      ["phone-pi", "Pi", `200 {"status": "sent", "targets": ["${FAKE_MAC}"]}`, "ok"],
      ["phone-pi", "iPhone", "GET /status → ping -c 1 -W 2 → {\"awake\": false}", "muted"],
      [null, "PC", "NIC matched the magic packet; resuming from sleep…"],
      ["phone-pi", "iPhone", `GET /status → {"awake": true, "ip": "${PC_IP}"}`, "ok"],
    ];
    steps.forEach(([l, from, text, tone], i) =>
      later(() => {
        setLink(l);
        addLog(from, text, tone);
      }, i * STEP_MS),
    );
    later(() => {
      setLink(null);
      setPhase("awake");
    }, steps.length * STEP_MS);
  };

  const openSsh = () => {
    if (phase !== "awake" || connected) return;
    addLog("iPhone", `Termius → ssh rahul@${PC_IP} (Tailscale, through the Pi)`);
    setSession((n) => n + 1);
    setConnected(true);
  };

  const logCalories = () => {
    if (calories.some((c) => c.time === NEXT_CALORIE.time)) return;
    addLog("iPhone", `Automation “workout ended” → POST /calories {"calories": ${NEXT_CALORIE.kcal}}`);
    later(() => {
      setCalories((c) => [...c, NEXT_CALORIE]);
      setNewestCal(NEXT_CALORIE.time);
      addLog("Pi", "201 stored in SQLite", "ok");
    }, STEP_MS);
  };

  const runCheck = useCallback(() => {
    setCheckStep(0);
    SUBMISSIONS.forEach((_, i) => later(() => setCheckStep(i + 1), (i + 1) * CHECK_STEP_MS));
  }, [later]);

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("asleep");
    setLink(null);
    setConnected(false);
    setLog([]);
    setCalories(CALORIES);
    setNewestCal(null);
    setCheckStep(-1);
  };

  const pcLabel = phase === "awake" ? (connected ? "awake · SSH open" : "awake") : phase === "waking" ? "waking…" : "asleep";
  const loggedWorkout = calories.some((c) => c.time === NEXT_CALORIE.time);

  return (
    <div className="border border-border bg-surface p-6 md:p-8">
      <style>{`@keyframes rdFlow{from{background-position:0 0}to{background-position:24px 0}}
.rd-flow{background-image:repeating-linear-gradient(90deg,var(--color-accent) 0 8px,transparent 8px 12px);animation:rdFlow .5s linear infinite}`}</style>
      <p className="text-xs text-accent tracking-[0.25em] uppercase mb-3 font-code">Interactive Demo</p>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-3">
        <h2 className="font-display text-2xl font-bold">Wake the PC from a phone, then work on it</h2>
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-2 text-xs text-text-muted font-code hover:text-accent"
        >
          <RotateCcw size={13} /> Reset
        </button>
      </div>
      <p className="text-text-muted leading-[1.8] font-light mb-8 max-w-3xl">
        A simulation of the real setup. Every request and response is canned, so it never contacts the
        Pi, the PC, HealthKit or Canvas. Run the iOS Shortcut to send Wake-on-LAN through the
        Raspberry Pi gateway. Once the PC is up, open Termius and type into the SSH session. The panels
        on the right show the HealthKit log and the Canvas submission check.
      </p>

      <div className="grid gap-6 items-start lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6 min-w-0">
          {/* Network diagram */}
          <div className="border border-border bg-frame p-5">
            <div className="flex items-center">
              <Node icon={<Smartphone size={20} />} title="iPhone" sub="iOS Shortcut · Termius" state="on" />
              <Wire active={link === "phone-pi"} label="HTTPS · Tailscale" />
              <Node icon={<Cpu size={20} />} title="Raspberry Pi" sub="wol-trigger (FastAPI)" state="on" />
              <Wire active={link === "pi-pc"} label="UDP :9 magic packet" />
              <Node
                icon={<Monitor size={20} />}
                title="Home PC"
                sub={pcLabel}
                state={phase === "awake" ? "on" : phase === "waking" ? "waking" : "off"}
              />
            </div>
            <p className="xl:hidden mt-3 mb-0 text-[10px] font-code text-text-muted text-center">
              iPhone → Pi: HTTPS over Tailscale · Pi → PC: UDP :9 magic packet
            </p>
            <div className="mt-5 font-code text-[12px] leading-[1.7] min-h-[120px] max-h-[180px] overflow-y-auto" aria-live="polite">
              {log.length === 0 ? (
                <p className="text-text-muted m-0">The PC is asleep. Run the “Wake PC” Shortcut on the phone →</p>
              ) : (
                log.map((l) => (
                  <div key={l.id} className="flex gap-3">
                    <span className="text-accent w-14 flex-shrink-0">{l.from}</span>
                    <span
                      className={`min-w-0 break-words ${
                        l.tone === "ok" ? "text-emerald-400" : l.tone === "muted" ? "text-text-muted" : "text-[rgba(232,234,240,0.85)]"
                      }`}
                    >
                      {l.text}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <FakeTerminal
            key={session}
            connected={connected}
            calories={calories}
            onCanvasCheck={runCheck}
            onExit={() => {
              setConnected(false);
              addLog("iPhone", "SSH session closed", "muted");
            }}
          />
        </div>

        <div className="flex flex-col gap-6">
          {/* Shortcuts on the phone */}
          <div className="border border-border bg-frame p-4">
            <p className="text-xs text-text-muted tracking-[0.1em] uppercase mb-3 font-code">iPhone · Shortcuts</p>
            <div className="grid grid-cols-2 gap-2">
              <Tile
                color="#ef4444"
                icon={<Power size={16} />}
                label={phase === "asleep" ? "Wake PC" : phase === "waking" ? "Waking…" : "PC is awake"}
                onClick={wake}
                disabled={phase !== "asleep"}
              />
              <Tile
                color="#0ea5e9"
                icon={<SquareTerminal size={16} />}
                label={connected ? "SSH connected" : "Open Termius"}
                onClick={openSsh}
                disabled={phase !== "awake" || connected}
              />
              <Tile
                color="#f59e0b"
                icon={<Flame size={16} />}
                label={loggedWorkout ? "Workout logged" : "Log workout kcal"}
                onClick={logCalories}
                disabled={loggedWorkout}
                wide
              />
            </div>
          </div>
          <HealthPanel calories={calories} newest={newestCal} />
          <CanvasPanel step={checkStep} onRun={runCheck} />
        </div>
      </div>
    </div>
  );
}

function Node({ icon, title, sub, state }: { icon: React.ReactNode; title: string; sub: string; state: "on" | "off" | "waking" }) {
  const dot = state === "on" ? "bg-emerald-400" : state === "waking" ? "bg-amber-300 animate-pulse" : "bg-[#3a414c]";
  return (
    <div
      className={`flex-shrink-0 w-[84px] sm:w-[140px] border px-1.5 sm:px-3 py-3 text-center transition-colors ${
        state === "off" ? "border-border opacity-60" : "border-accent-border-30"
      }`}
    >
      <div className={`mx-auto mb-1.5 w-fit ${state === "off" ? "text-text-muted" : "text-accent"}`}>{icon}</div>
      <p className="text-sm text-text m-0">{title}</p>
      <p className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted font-code m-0 mt-0.5">
        <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
        {sub}
      </p>
    </div>
  );
}

function Wire({ active, label }: { active: boolean; label: string }) {
  return (
    <div className="flex-1 min-w-[24px] px-2 flex flex-col items-center gap-1">
      <span className={`block w-full h-[2px] ${active ? "rd-flow" : "bg-border"}`} />
      <span className={`hidden xl:block text-[10px] font-code text-center leading-tight ${active ? "text-accent" : "text-text-muted"}`}>{label}</span>
    </div>
  );
}

type TileProps = { color: string; icon: React.ReactNode; label: string; onClick: () => void; disabled: boolean; wide?: boolean };

function Tile({ color, icon, label, onClick, disabled, wide }: TileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex flex-col items-start gap-3 rounded-xl p-3 text-left text-white text-[13px] font-medium transition-opacity disabled:opacity-45 hover:opacity-90 ${
        wide ? "col-span-2" : ""
      }`}
      style={{ background: color }}
    >
      {icon}
      {label}
    </button>
  );
}
