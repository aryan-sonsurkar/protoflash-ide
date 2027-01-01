import { useEffect, useRef, useState } from 'react';
import {
  CircleCheck,
  FolderOpen,
  House,
  Plug,
  Save,
  SquareTerminal,
  Zap,
} from 'lucide-react';
import {
  BAUD_RATES,
  BLOCK_CATEGORIES,
  COM_PORTS,
  INITIAL_CANVAS,
  MODE_BADGES,
  SERIAL_TEMPLATES,
  starterCode,
  type BlockDef,
  type Board,
  type HardwareMode,
} from './data';
import { CodeEditor } from './CodeEditor';
import { Dropdown, useToast } from './ui';

interface HardwareWorkspaceProps {
  mode: HardwareMode;
  board: Board;
  port: string;
  onBack: () => void;
  onBoardChange: (b: Board) => void;
  onPortChange: (p: string) => void;
  boards: Board[];
}

// --- Verify & Flash overlay -------------------------------------------------

interface FlashOverlayProps {
  board: Board;
  port: string;
  onClose: () => void;
}

function FlashOverlay({ board, port, onClose }: FlashOverlayProps) {
  const [step, setStep] = useState(1); // 1 compiling, 2 detecting, 3 uploading, 4 done
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (step === 1) {
      const t = window.setTimeout(() => setStep(2), 1400);
      return () => window.clearTimeout(t);
    }
    if (step === 2) {
      const t = window.setTimeout(() => setStep(3), 1000);
      return () => window.clearTimeout(t);
    }
    if (step === 3) {
      const iv = window.setInterval(() => {
        setProgress((p) => {
          if (p >= 100) {
            window.clearInterval(iv);
            setStep(4);
            return 100;
          }
          return Math.min(100, p + 4 + Math.random() * 7);
        });
      }, 110);
      return () => window.clearInterval(iv);
    }
    return undefined;
  }, [step]);

  const steps = [
    { label: `Compiling for ${board.name}`, done: step > 1 },
    { label: `Detecting Port ${port.split(' ')[0]}`, done: step > 2 },
    { label: 'Uploading', done: step > 3 },
  ];

  return (
    <div className="animate-slide-up absolute inset-x-0 bottom-0 z-40 border-t border-edge bg-panel/95 px-6 pb-5 pt-4 shadow-[0_-16px_40px_-20px_rgba(0,0,0,0.8)] backdrop-blur">
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-bold text-slate-100">
            {step === 4 ? 'Flash successful' : 'Verify & Flash'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-500 transition hover:text-slate-300"
          >
            {step === 4 ? 'Close' : 'Cancel'}
          </button>
        </div>

        {/* Steps */}
        <div className="mb-4 flex items-center gap-3">
          {steps.map((s, i) => (
            <div key={s.label} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  s.done
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : step === i + 1
                      ? 'bg-flame/20 text-flame'
                      : 'bg-card text-slate-600'
                }`}
              >
                {s.done ? <CircleCheck size={13} /> : i + 1}
              </span>
              <span
                className={`truncate text-xs ${
                  s.done ? 'text-slate-400' : step === i + 1 ? 'text-slate-200' : 'text-slate-600'
                }`}
              >
                {s.label}
              </span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-edge" />}
            </div>
          ))}
        </div>

        {/* Progress bar */}
        {step === 3 && (
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-card">
              <div
                className="h-full rounded-full bg-gradient-to-r from-flame-start to-flame-end transition-[width] duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="w-10 text-right font-mono text-xs text-flame">
              {Math.round(progress)}%
            </span>
          </div>
        )}

        {step === 4 && (
          <div className="flex items-center gap-3">
            <CircleCheck size={18} className="text-emerald-400" />
            <p className="text-xs text-slate-400">
              {board.name} programmed via {port.split(' ')[0]} — 312 KB uploaded in 4.2 s
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// --- Serial monitor ---------------------------------------------------------

function SerialMonitor({ board }: { board: Board }) {
  const [lines, setLines] = useState<string[]>([
    `# serial monitor — ${board.name} @ 115200 baud`,
    '# connected, waiting for output…',
  ]);
  const [baud, setBaud] = useState(BAUD_RATES[1]);
  const [input, setInput] = useState('');
  const [paused, setPaused] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (paused) return undefined;
    const iv = window.setInterval(() => {
      const tpl = SERIAL_TEMPLATES[Math.floor(Math.random() * SERIAL_TEMPLATES.length)];
      const ts = new Date().toTimeString().slice(0, 8);
      setLines((prev) => [...prev.slice(-199), `[${ts}] ${tpl}`]);
    }, 900);
    return () => window.clearInterval(iv);
  }, [paused]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [lines]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setLines((prev) => [...prev.slice(-199), `> ${input.trim()}`]);
    setInput('');
  };

  return (
    <div className="flex h-52 shrink-0 flex-col border-t border-edge bg-panel">
      {/* header */}
      <div className="flex items-center justify-between border-b border-edge px-4 py-2">
        <div className="flex items-center gap-2">
          <SquareTerminal size={14} className="text-flame" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Serial Monitor
          </span>
          <span className="rounded bg-card px-1.5 py-0.5 text-[10px] text-slate-500">
            {board.name}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Dropdown value={baud} options={BAUD_RATES} onChange={setBaud} className="w-24" />
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className={`rounded-md border px-2 py-1 text-[11px] transition ${
              paused
                ? 'border-flame/60 text-flame'
                : 'border-edge text-slate-400 hover:border-slate-500'
            }`}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={() => setLines([])}
            className="rounded-md border border-edge px-2 py-1 text-[11px] text-slate-400 transition hover:border-slate-500"
          >
            Clear
          </button>
        </div>
      </div>

      {/* output */}
      <div className="flex-1 overflow-y-auto px-4 py-2 font-mono text-[12px] leading-5">
        {lines.map((l, i) => (
          <div
            key={i}
            className={
              l.startsWith('#')
                ? 'text-slate-600'
                : l.startsWith('>')
                  ? 'text-flame'
                  : 'text-emerald-400/90'
            }
          >
            {l}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* input */}
      <form onSubmit={send} className="flex gap-2 border-t border-edge px-4 py-2">
        <span className="self-center font-mono text-xs text-slate-600">&gt;</span>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Send a command to the board…"
          className="min-w-0 flex-1 bg-transparent font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-md border border-edge px-2 py-1 text-[11px] text-slate-400 transition hover:border-flame/60 hover:text-flame"
        >
          Send
        </button>
      </form>
    </div>
  );
}

// --- Main workspace ---------------------------------------------------------

export function HardwareWorkspace({
  mode,
  board,
  port,
  onBack,
  onBoardChange,
  onPortChange,
  boards,
}: HardwareWorkspaceProps) {
  const [blocks, setBlocks] = useState<BlockDef[]>(INITIAL_CANVAS);
  const [code, setCode] = useState(() => starterCode(mode, board.name));
  const [serialOpen, setSerialOpen] = useState(false);
  const [flashOpen, setFlashOpen] = useState(false);
  const [activeCat, setActiveCat] = useState(BLOCK_CATEGORIES[0].name);
  const toast = useToast();

  // Re-seed the starter code when mode or board changes.
  useEffect(() => {
    setCode(starterCode(mode, board.name));
  }, [mode, board.name]);

  const addBlock = (b: BlockDef) => {
    setBlocks((prev) => [...prev, { ...b, id: `${b.id}-${Date.now()}` }]);
    toast.show(`Added “${b.label}”`);
  };

  const isBlocks = mode === 'blocks';

  return (
    <div className="flex h-full flex-col bg-ink">
      {/* ---- Top toolbar ---- */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-edge bg-panel px-3">
        {/* left: back + mode badge */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg border border-edge bg-card px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-flame/60 hover:text-flame"
          >
            <House size={14} />
            Home
          </button>
          <span className="rounded-full bg-flame/15 px-2.5 py-1 text-[11px] font-bold text-flame">
            {MODE_BADGES[mode]}
          </span>
          <span className="hidden text-[11px] text-slate-600 sm:inline">|</span>
        </div>

        {/* center: board + port dropdowns */}
        <div className="flex items-center gap-2">
          <Dropdown
            value={board.name}
            options={boards.map((b) => b.name)}
            onChange={(name) => {
              const next = boards.find((b) => b.name === name);
              if (next) onBoardChange(next);
            }}
            className="w-44"
          />
          <Dropdown value={port} options={COM_PORTS} onChange={onPortChange} className="w-48" />
        </div>

        {/* right: actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toast.show('Project saved')}
            title="Save"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-card text-slate-400 transition hover:border-flame/60 hover:text-flame"
          >
            <Save size={15} />
          </button>
          <button
            type="button"
            onClick={() => toast.show('Open dialog (mock)')}
            title="Open"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-card text-slate-400 transition hover:border-flame/60 hover:text-flame"
          >
            <FolderOpen size={15} />
          </button>
          <button
            type="button"
            onClick={() => setSerialOpen((v) => !v)}
            title="Serial Monitor"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
              serialOpen
                ? 'border-flame/60 bg-flame/10 text-flame'
                : 'border-edge bg-card text-slate-400 hover:border-flame/60 hover:text-flame'
            }`}
          >
            <Plug size={15} />
          </button>
          <button
            type="button"
            onClick={() => setFlashOpen(true)}
            className="btn-flame flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold"
          >
            <Zap size={14} />
            Verify &amp; Flash
          </button>
        </div>
      </header>

      {/* ---- Body ---- */}
      <div className="relative flex min-h-0 flex-1">
        {isBlocks ? (
          <>
            {/* block categories sidebar */}
            <aside className="flex w-56 shrink-0 flex-col overflow-y-auto border-r border-edge bg-panel">
              <p className="px-4 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Hardware Blocks
              </p>
              {BLOCK_CATEGORIES.map((cat) => (
                <div key={cat.name} className="px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setActiveCat(cat.name)}
                    className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                      activeCat === cat.name
                        ? 'bg-flame/10 text-flame'
                        : 'text-slate-400 hover:bg-card hover:text-slate-200'
                    }`}
                  >
                    {cat.name}
                    <span className="text-[10px] text-slate-600">{cat.blocks.length}</span>
                  </button>
                  {activeCat === cat.name && (
                    <div className="mt-1 flex flex-col gap-1.5 pb-1 pl-1 pr-1">
                      {cat.blocks.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => addBlock(b)}
                          className="flex items-center gap-2 rounded-md border border-edge bg-card px-2 py-1.5 text-left text-[11px] text-slate-300 transition hover:border-flame/60 hover:text-slate-100"
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: b.color }}
                          />
                          <span className="truncate">{b.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </aside>

            {/* canvas */}
            <div className="canvas-grid relative flex-1 overflow-y-auto p-8">
              <div className="mx-auto flex max-w-lg flex-col gap-1.5">
                {blocks.map((b, i) => (
                  <div
                    key={b.id}
                    className={`group relative flex items-center justify-between rounded-md px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-black/30 transition hover:-translate-y-0.5 ${
                      b.indent ? 'ml-8' : ''
                    }`}
                    style={{ backgroundColor: b.color }}
                  >
                    <span>{b.label}</span>
                    <button
                      type="button"
                      onClick={() => setBlocks((prev) => prev.filter((_, j) => j !== i))}
                      title="Remove block"
                      className="ml-3 hidden text-white/70 transition hover:text-white group-hover:block"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <p className="mt-3 text-center text-[11px] text-slate-600">
                  Click a block in the sidebar to add it · hover a block to remove it
                </p>
              </div>
            </div>
          </>
        ) : (
          /* text-based editor fills the whole body */
          <div className="min-w-0 flex-1">
            <CodeEditor code={code} lang={mode === 'python' ? 'python' : mode === 'ml' ? 'ml' : 'cpp'} onChange={setCode} />
          </div>
        )}

        {/* flash overlay */}
        {flashOpen && (
          <FlashOverlay board={board} port={port} onClose={() => setFlashOpen(false)} />
        )}
      </div>

      {/* ---- serial monitor ---- */}
      {serialOpen && <SerialMonitor board={board} />}
    </div>
  );
}
