import React, { useEffect, useRef, useState } from 'react';
import { Cpu, Play, Square, Volume2, X } from 'lucide-react';
import type { TargetBoard } from '../types/ide';

interface VirtualBoardSimulatorProps {
  open: boolean;
  onClose: () => void;
  board: TargetBoard;
  workspaceState: Record<string, unknown>;
  soundVolume: number;
}

type SimAction =
  | { type: 'led'; on: boolean }
  | { type: 'buzzer'; on: boolean; freq?: number }
  | { type: 'delay'; ms: number }
  | { type: 'serial'; text: string }
  | { type: 'matrix'; icon: 'HEART' | 'HAPPY' | 'CLEAR' | 'TEXT'; text?: string };

interface RawBlock {
  type?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: RawBlock; shadow?: RawBlock }>;
  next?: { block?: RawBlock };
}

function readNum(input?: { block?: RawBlock; shadow?: RawBlock }, fallback = 500): number {
  const node = input?.block || input?.shadow;
  const val = node?.fields?.NUM;
  return typeof val === 'number' ? val : Number(val) || fallback;
}

function readText(input?: { block?: RawBlock; shadow?: RawBlock }, fallback = ''): string {
  const node = input?.block || input?.shadow;
  if (!node) return fallback;
  if (node.type === 'nano_ultrasonic' || node.type === 'esp32_sensor_ultrasonic') {
    return `${Math.floor(14 + Math.random() * 18)} cm`;
  }
  const val = node.fields?.TEXT ?? node.fields?.NUM;
  return val !== undefined ? String(val) : fallback;
}

function compileActionsFromBlock(block: RawBlock | undefined, out: SimAction[]) {
  let curr: RawBlock | undefined = block;
  let guard = 0;
  while (curr && guard < 100) {
    guard += 1;
    const t = curr.type || '';
    if (t === 'esp32_program') {
      compileActionsFromBlock(curr.inputs?.SETUP?.block, out);
      compileActionsFromBlock(curr.inputs?.LOOP?.block, out);
    } else if (t === 'controls_repeat_ext') {
      const times = Math.min(10, Math.max(1, readNum(curr.inputs?.TIMES, 3)));
      const inner: SimAction[] = [];
      compileActionsFromBlock(curr.inputs?.DO?.block, inner);
      for (let i = 0; i < times; i++) out.push(...inner);
    } else if (t === 'pb_forever') {
      const inner: SimAction[] = [];
      compileActionsFromBlock(curr.inputs?.DO?.block, inner);
      for (let i = 0; i < 3; i++) out.push(...inner);
    } else if (t === 'nano_led' || t === 'esp32_actuator_led' || t === 'esp32_digital_write' || t === 'nano_digital_write') {
      const st = String(curr.fields?.STATE ?? 'HIGH');
      out.push({ type: 'led', on: st === 'HIGH' || st === '1' });
    } else if (t === 'esp32_delay_ms') {
      out.push({ type: 'delay', ms: Math.min(3000, Math.max(80, readNum(curr.inputs?.MS, 500))) });
    } else if (t === 'pb_wait_secs') {
      out.push({ type: 'delay', ms: Math.min(3000, Math.max(100, readNum(curr.inputs?.SECS, 1) * 1000)) });
    } else if (t === 'nano_buzzer' || t === 'esp32_onboard_buzzer' || t === 'esp32_actuator_buzzer') {
      const mode = String(curr.fields?.MODE ?? curr.fields?.STATE ?? 'HIGH');
      out.push({ type: 'buzzer', on: mode !== 'OFF' && mode !== 'LOW', freq: 520 });
    } else if (t === 'pb_play_tone') {
      const freq = readNum(curr.inputs?.FREQ, 440);
      const ms = Math.min(2000, Math.max(150, readNum(curr.inputs?.SECS, 0.4) * 1000));
      out.push({ type: 'buzzer', on: true, freq }, { type: 'delay', ms }, { type: 'buzzer', on: false });
    } else if (t === 'esp32_serial_print' || t === 'pb_say' || t === 'pb_say_for') {
      const msg = readText(curr.inputs?.VALUE || curr.inputs?.MSG, 'Hello!');
      out.push({ type: 'serial', text: msg });
    } else if (t === 'microbit_show_icon') {
      const icon = String(curr.fields?.ICON ?? 'HEART') === 'HAPPY' ? 'HAPPY' : 'HEART';
      out.push({ type: 'matrix', icon });
    } else if (t === 'microbit_clear_display') {
      out.push({ type: 'matrix', icon: 'CLEAR' });
    } else if (t === 'microbit_show_text' || t === 'microbit_show_number') {
      const txt = readText(curr.inputs?.TEXT || curr.inputs?.NUM, 'Hi!');
      out.push({ type: 'matrix', icon: 'TEXT', text: txt }, { type: 'serial', text: txt });
    }
    curr = curr.next?.block;
  }
}

const HEART_GRID = [
  0, 1, 0, 1, 0,
  1, 1, 1, 1, 1,
  1, 1, 1, 1, 1,
  0, 1, 1, 1, 0,
  0, 0, 1, 0, 0,
];

const HAPPY_GRID = [
  0, 1, 0, 1, 0,
  0, 1, 0, 1, 0,
  0, 0, 0, 0, 0,
  1, 0, 0, 0, 1,
  0, 1, 1, 1, 0,
];

export const VirtualBoardSimulator: React.FC<VirtualBoardSimulatorProps> = ({
  open,
  onClose,
  board,
  workspaceState,
  soundVolume,
}) => {
  const [running, setRunning] = useState(false);
  const [ledOn, setLedOn] = useState(false);
  const [buzzerOn, setBuzzerOn] = useState(false);
  const [matrixMode, setMatrixMode] = useState<'HEART' | 'HAPPY' | 'CLEAR' | 'TEXT'>('HEART');
  const [serialLines, setSerialLines] = useState<string[]>([]);
  const cancelRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
    };
  }, []);

  if (!open) return null;

  const playBeep = (freq = 520) => {
    if (soundVolume <= 0 || typeof window === 'undefined') return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = (soundVolume / 100) * 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // Ignore audio errors
    }
  };

  const handleRun = async () => {
    cancelRef.current = false;
    setRunning(true);
    setSerialLines(['Simulator started!']);

    const topBlocks = (workspaceState as { blocks?: { blocks?: RawBlock[] } })?.blocks?.blocks || [];
    const actions: SimAction[] = [];
    for (const b of topBlocks) {
      compileActionsFromBlock(b, actions);
    }

    if (actions.length === 0) {
      actions.push(
        { type: 'led', on: true },
        { type: 'serial', text: 'LED ON!' },
        { type: 'delay', ms: 500 },
        { type: 'led', on: false },
        { type: 'serial', text: 'LED OFF!' }
      );
    }

    for (const act of actions) {
      if (cancelRef.current) break;
      if (act.type === 'led') {
        setLedOn(act.on);
      } else if (act.type === 'buzzer') {
        setBuzzerOn(act.on);
        if (act.on) playBeep(act.freq);
      } else if (act.type === 'serial') {
        setSerialLines((prev) => [...prev.slice(-4), act.text]);
      } else if (act.type === 'matrix') {
        setMatrixMode(act.icon);
      } else if (act.type === 'delay') {
        await new Promise((r) => setTimeout(r, act.ms));
      }
    }

    if (!cancelRef.current) {
      setBuzzerOn(false);
      setRunning(false);
    }
  };

  const handleStop = () => {
    cancelRef.current = true;
    setRunning(false);
    setLedOn(false);
    setBuzzerOn(false);
    setSerialLines((prev) => [...prev.slice(-4), 'Stopped.']);
  };

  const grid = matrixMode === 'HAPPY' ? HAPPY_GRID : matrixMode === 'CLEAR' ? Array(25).fill(0) : HEART_GRID;

  return (
    <aside className="sim-drawer" aria-label="Virtual Board Simulator">
      <div className="panel-header">
        <div className="panel-title-group">
          <Cpu size={16} className="accent-icon" />
          <span className="panel-title">Virtual Board ({board.toUpperCase()})</span>
        </div>
        <button
          type="button"
          className="ghost-icon-btn"
          onClick={() => {
            handleStop();
            onClose();
          }}
          aria-label="Close Simulator"
        >
          <X size={15} />
        </button>
      </div>

      <div className="sim-controls-row">
        <button
          type="button"
          className="sim-run-btn"
          onClick={handleRun}
          disabled={running}
        >
          <Play size={14} fill="currentColor" />
          <span>{running ? 'Running...' : 'Run Simulation'}</span>
        </button>
        <button
          type="button"
          className="sim-stop-btn"
          onClick={handleStop}
          disabled={!running}
        >
          <Square size={13} fill="currentColor" />
          <span>Stop</span>
        </button>
      </div>

      <div className="sim-stage-card">
        <div className={`sim-board-visual ${board === 'microbit' ? 'microbit' : ''}`}>
          {/* Onboard LED */}
          <div className="sim-led-row">
            <div className={`sim-led-bulb ${ledOn ? 'on' : ''}`} />
            <span>Onboard LED: {ledOn ? 'ON' : 'OFF'}</span>
          </div>

          {/* 5x5 Matrix (especially for micro:bit) */}
          {board === 'microbit' && (
            <div className="sim-matrix-grid" aria-label="micro:bit LED matrix">
              {grid.map((lit, i) => (
                <div key={i} className={`sim-matrix-dot ${lit ? 'lit' : ''}`} />
              ))}
            </div>
          )}

          {/* Buzzer */}
          <div className={`sim-buzzer-pill ${buzzerOn ? 'ringing' : ''}`}>
            <Volume2 size={16} />
            <span>{buzzerOn ? 'Buzzer Beeping!' : 'Buzzer Quiet'}</span>
          </div>

          {/* Interactive Virtual Buttons */}
          <div className="sim-buttons-row">
            <button
              type="button"
              className="sim-hw-btn"
              onClick={() => setSerialLines((p) => [...p.slice(-4), 'Button A pressed!'])}
            >
              Btn A
            </button>
            <button
              type="button"
              className="sim-hw-btn"
              onClick={() => setSerialLines((p) => [...p.slice(-4), 'Button B pressed!'])}
            >
              Btn B
            </button>
          </div>
        </div>
      </div>

      <div className="sim-serial-bubble">
        <div className="sim-serial-title">Board Says (Serial)</div>
        <div className="sim-serial-lines">
          {serialLines.length === 0 ? (
            <span className="sim-serial-empty">Click "Run Simulation" to test your blocks!</span>
          ) : (
            serialLines.map((line, i) => <div key={i}>{line}</div>)
          )}
        </div>
      </div>
    </aside>
  );
};
