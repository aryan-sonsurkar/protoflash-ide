import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  FolderOpen,
  House,
  Loader2,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  Upload,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import {
  BlocklyWorkspace,
  type BlocklyWorkspaceHandle,
} from '../components/BlocklyWorkspace';
import {
  connectSerialMonitor,
  disconnectSerialMonitor,
  fetchSerialPorts,
  formatSerialConnectError,
  openProjectFromDisk,
  runCompile,
  runUpload,
  saveProjectToDisk,
  sendSerialMonitorLine,
  subscribeCliEvents,
} from '../services/ideBridge';
import type { FlashStatus, ProjectFile } from '../types/ide';
import {
  BAUD_RATES,
  HARDWARE_TINYML_PROJECTS,
  MODE_BADGES,
  starterCode,
  type Board,
  type HardwareMode,
} from './data';
import { CodeEditor } from './CodeEditor';
import { LocalAiModal } from './LocalAiModal';
import { TUTORIAL_PROJECTS } from './tutorialsData';
import { Dropdown, Modal, useToast } from './ui';

interface HardwareWorkspaceProps {
  mode: HardwareMode;
  theme: 'light' | 'dark';
  board: Board;
  port: string;
  onBack: () => void;
  onBoardChange: (b: Board) => void;
  onPortChange: (p: string) => void;
  onOpenSettings: () => void;
  boards: Board[];
}

function makeDefaultCanvasState(boardName: string): Record<string, unknown> {
  return {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'board_startup',
          id: 'board_start_root',
          x: 36,
          y: 28,
          fields: { BOARD: boardName },
          next: {
            block: {
              type: 'esp32_program',
              id: 'prog_root',
            },
          },
        },
      ],
    },
  };
}

// --- Real-Time Verify & Flash Overlay ---------------------------------------

function FlashOverlay({
  board,
  port,
  actionLabel,
  status,
  logs,
  onClose,
}: {
  board: Board;
  port: string;
  actionLabel: 'Verify' | 'Upload';
  status: FlashStatus;
  logs: { stream: string; line: string }[];
  onClose: () => void;
}) {
  const endRef = useRef<HTMLDivElement | null>(null);
  const [copiedError, setCopiedError] = useState(false);
  const isBusy = status === 'Compiling' || status === 'Uploading';
  const isSuccess = status === 'Success';
  const isError = status === 'Error';

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const step =
    status === 'Compiling'
      ? 1
      : status === 'Uploading'
        ? 3
        : isSuccess
          ? 4
          : 1;

  const steps =
    actionLabel === 'Verify'
      ? [{ label: `Compiling for ${board.name}`, done: isSuccess }]
      : [
          { label: `Compiling for ${board.name}`, done: step > 1 },
          { label: `Connecting ${port.split(' ')[0] || 'Target'}`, done: step > 2 },
          { label: 'Flashing to board', done: step > 3 },
        ];

  const latestNonEmpty = [...logs].reverse().find((l) => l.line.trim().length > 0)?.line || '';
  const errorLines = logs.filter((l) => l.stream === 'stderr' || /error|failed|fatal/i.test(l.line));
  const exactStatusLine = isError
    ? errorLines[errorLines.length - 1]?.line || latestNonEmpty || 'Operation failed.'
    : latestNonEmpty || (actionLabel === 'Verify' ? 'Compiling sketch…' : 'Starting arduino-cli…');

  const radarColor = isError
    ? 'border-red-500 bg-red-500/20 text-red-400'
    : isSuccess
      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-400'
      : 'border-flame bg-flame/20 text-flame';

  const copyErrorText = () => {
    const payload = logs.map((l) => l.line).join('\n') || exactStatusLine;
    void navigator.clipboard.writeText(payload);
    setCopiedError(true);
    setTimeout(() => setCopiedError(false), 1600);
  };

  return (
    <div className="animate-slide-up absolute inset-x-0 bottom-0 z-40 border-t border-edge bg-panel/95 px-6 pb-5 pt-4 shadow-[0_-16px_40px_-20px_rgba(0,0,0,0.85)] backdrop-blur">
      <div className="mx-auto max-w-3xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* Radar Signal Indicator */}
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
              {(isBusy || isError) && (
                <span
                  className={`absolute inset-0 animate-ping rounded-full opacity-55 ${
                    isError ? 'bg-red-500' : 'bg-flame'
                  }`}
                />
              )}
              <span
                className={`relative flex h-8 w-8 items-center justify-center rounded-full border ${radarColor}`}
              >
                {isBusy ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : isSuccess ? (
                  <CheckCircle2 size={16} />
                ) : isError ? (
                  <XCircle size={16} />
                ) : null}
              </span>
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-100">
                {status === 'Compiling'
                  ? `Verifying code for ${board.name}…`
                  : status === 'Uploading'
                    ? `Uploading to ${board.name} (${port.split(' ')[0]})…`
                    : isSuccess
                      ? actionLabel === 'Verify'
                        ? `Verified cleanly for ${board.name}!`
                        : `Uploaded! Running on ${board.name}`
                      : isError
                        ? `${actionLabel} Failed`
                        : actionLabel}
              </p>
              <p
                className={`truncate font-mono text-[11px] ${
                  isError ? 'text-red-400' : 'text-slate-400'
                }`}
              >
                {exactStatusLine}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isError && (
              <button
                type="button"
                onClick={copyErrorText}
                className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-2.5 py-1 text-xs font-semibold text-red-300 transition hover:bg-red-500/25"
              >
                {copiedError ? <Check size={12} /> : <Copy size={12} />}
                {copiedError ? 'Copied Error' : 'Copy Error'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-semibold text-slate-400 transition hover:text-slate-200"
            >
              {isBusy ? 'Hide' : 'Close'}
            </button>
          </div>
        </div>

        <div className="mb-3 flex items-center gap-3">
          {steps.map((s, i) => (
            <div key={s.label} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  s.done
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : step === i + 1 && isBusy
                      ? 'bg-flame/20 text-flame'
                      : 'bg-card text-slate-600'
                }`}
              >
                {s.done ? <CheckCircle2 size={13} /> : i + 1}
              </span>
              <span
                className={`truncate text-xs ${
                  s.done ? 'text-slate-400' : step === i + 1 ? 'text-slate-100' : 'text-slate-600'
                }`}
              >
                {s.label}
              </span>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-edge" />}
            </div>
          ))}
        </div>

        {/* Live CLI output log box */}
        <div className="max-h-36 overflow-y-auto rounded-xl border border-edge bg-ink p-3 font-mono text-[11px] leading-5">
          {logs.length === 0 ? (
            <div className="text-slate-500">Starting arduino-cli…</div>
          ) : (
            logs.map((l, idx) => (
              <div
                key={idx}
                className={
                  l.stream === 'stderr'
                    ? 'text-red-400'
                    : l.stream === 'system'
                      ? 'text-flame'
                      : 'text-slate-300'
                }
              >
                {l.line}
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>
      </div>
    </div>
  );
}

// --- Real-Time Serial Monitor -----------------------------------------------

function SerialMonitor({
  board,
  port,
  connected,
  baud,
  lines,
  onBaudChange,
  onToggleConnect,
  onClear,
  onSendLine,
}: {
  board: Board;
  port: string;
  connected: boolean;
  baud: string;
  lines: string[];
  onBaudChange: (next: string) => void;
  onToggleConnect: () => void;
  onClear: () => void;
  onSendLine: (text: string) => void;
}) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [lines]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendLine(input.trim());
    setInput('');
  };

  return (
    <div className="flex h-52 shrink-0 flex-col border-t border-edge bg-panel">
      <div className="flex items-center justify-between border-b border-edge px-4 py-2">
        <div className="flex items-center gap-2">
          <SquareTerminal size={14} className="text-flame" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Serial Monitor
          </span>
          <span className="rounded bg-card px-2 py-0.5 text-[10px] font-semibold text-slate-400">
            {board.name} · {port.split(' ')[0] || 'No port'}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              connected
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-card text-slate-500'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Dropdown value={baud} options={BAUD_RATES} onChange={onBaudChange} className="w-24" />
          <button
            type="button"
            onClick={onToggleConnect}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
              connected
                ? 'border-red-500/50 bg-red-500/10 text-red-400 hover:bg-red-500/20'
                : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
            }`}
          >
            {connected ? 'Disconnect' : 'Connect'}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="rounded-md border border-edge px-2 py-1 text-[11px] text-slate-400 transition hover:border-slate-500"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2 font-mono text-[12px] leading-5">
        {lines.length === 0 ? (
          <div className="text-slate-500">
            {connected ? 'Listening for serial output…' : 'Click Connect to read live data from your board.'}
          </div>
        ) : (
          lines.map((l, i) => (
            <div
              key={i}
              className={
                l.startsWith('#')
                  ? 'text-slate-500'
                  : l.startsWith('>')
                    ? 'text-flame'
                    : 'text-emerald-400/90'
              }
            >
              {l}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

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
          className="rounded-md border border-edge px-2.5 py-1 text-[11px] text-slate-400 transition hover:border-flame/60 hover:text-flame"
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
  theme,
  board,
  port,
  onBack,
  onBoardChange,
  onPortChange,
  onOpenSettings,
  boards,
}: HardwareWorkspaceProps) {
  const blocklyRef = useRef<BlocklyWorkspaceHandle | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [textCode, setTextCode] = useState(() => starterCode(mode, board.name));
  const [serialOpen, setSerialOpen] = useState(false);

  const [availablePorts, setAvailablePorts] = useState<string[]>([]);
  const [otaMode, setOtaMode] = useState(false);
  const [otaIp, setOtaIp] = useState(() => localStorage.getItem('protoflash_ota_ip') || '');

  const isEsp32 =
    board.targetBoard === 'esp32' ||
    board.targetBoard === 'esp32s3' ||
    board.targetBoard === 'xiao-esp32';
  const activeTarget = otaMode && isEsp32 ? otaIp.trim() : port;

  // Flash state
  const [flashOpen, setFlashOpen] = useState(false);
  const [flashAction, setFlashAction] = useState<'Verify' | 'Upload'>('Upload');
  const [flashStatus, setFlashStatus] = useState<FlashStatus>('Idle');
  const [flashLogs, setFlashLogs] = useState<{ stream: string; line: string }[]>([]);

  // Serial state
  const [serialConnected, setSerialConnected] = useState(false);
  const [baud, setBaud] = useState(BAUD_RATES[1]);
  const [serialLines, setSerialLines] = useState<string[]>([]);
  const [mlModalOpen, setMlModalOpen] = useState(false);
  const [tutorialsOpen, setTutorialsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const toast = useToast();

  const refreshPorts = async () => {
    try {
      const list = await fetchSerialPorts(false);
      if (list.length > 0) {
        const names = list.map((p) => p.portName);
        setAvailablePorts(names);
        if (!names.includes(port)) {
          onPortChange(names[0]);
        }
      } else {
        setAvailablePorts([]);
      }
    } catch {
      setAvailablePorts([]);
    }
  };

  useEffect(() => {
    void refreshPorts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | null = null;
    void subscribeCliEvents(
      (ev) => {
        if (!cancelled) {
          setFlashLogs((prev) => [...prev.slice(-200), { stream: ev.stream, line: ev.line }]);
        }
      },
      (st) => {
        if (!cancelled) {
          setFlashStatus(st);
        }
      },
      (ser) => {
        if (!cancelled) {
          setSerialLines((prev) => [...prev.slice(-299), ser.data]);
        }
      }
    ).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    setTextCode(starterCode(mode, board.name));
    if (mode === 'blocks') {
      blocklyRef.current?.loadState(makeDefaultCanvasState(board.name));
    }
  }, [mode, board.name]);

  const handleVerify = async () => {
    if (flashStatus === 'Compiling' || flashStatus === 'Uploading') return;
    setFlashAction('Verify');
    setFlashLogs([]);
    setFlashOpen(true);

    const activeCode = mode === 'blocks' ? generatedCode : textCode;
    const customCliPath = localStorage.getItem('protoflash_cli_path') || '';

    try {
      await runCompile(
        activeCode,
        board.fqbn,
        false,
        customCliPath,
        (ev) => setFlashLogs((prev) => [...prev.slice(-200), { stream: ev.stream, line: ev.line }]),
        setFlashStatus
      );
    } catch (err) {
      setFlashLogs((prev) => [...prev, { stream: 'stderr', line: String(err) }]);
      setFlashStatus('Error');
    }
  };

  const handleUpload = async () => {
    if (flashStatus === 'Compiling' || flashStatus === 'Uploading') return;
    const target = otaMode && isEsp32 ? otaIp.trim() : port.split(' ')[0] || port;
    if (!target) {
      toast.show(
        otaMode && isEsp32
          ? 'Enter your ESP32 Wi-Fi OTA IP address (e.g. 192.168.43.100).'
          : 'No board plugged in. Connect via USB or switch to Wi-Fi OTA.'
      );
      return;
    }

    setFlashAction('Upload');
    setFlashLogs([]);
    setFlashOpen(true);

    if (serialConnected) {
      await disconnectSerialMonitor(false);
      setSerialConnected(false);
    }

    const activeCode = mode === 'blocks' ? generatedCode : textCode;
    const customCliPath = localStorage.getItem('protoflash_cli_path') || '';

    try {
      await runUpload(
        activeCode,
        board.fqbn,
        target,
        false,
        customCliPath,
        (ev) => setFlashLogs((prev) => [...prev.slice(-200), { stream: ev.stream, line: ev.line }]),
        setFlashStatus
      );
    } catch (err) {
      setFlashLogs((prev) => [...prev, { stream: 'stderr', line: String(err) }]);
      setFlashStatus('Error');
    }
  };

  const handleToggleSerialConnect = async () => {
    if (serialConnected) {
      await disconnectSerialMonitor(false);
      setSerialConnected(false);
      setSerialLines((prev) => [...prev, '# Disconnected']);
      return;
    }
    const cleanPort = port.split(' ')[0] || port;
    try {
      await connectSerialMonitor(cleanPort, Number(baud) || 115200, false, (ser) => {
        setSerialLines((prev) => [...prev.slice(-199), ser.data]);
      });
      setSerialConnected(true);
      setSerialLines((prev) => [...prev, `# Connected to ${cleanPort} @ ${baud} baud`]);
    } catch (err) {
      setSerialLines((prev) => [...prev, `# ${formatSerialConnectError(err, cleanPort)}`]);
    }
  };

  const handleSendSerial = async (line: string) => {
    const cleanPort = port.split(' ')[0] || port;
    setSerialLines((prev) => [...prev.slice(-199), `> ${line}`]);
    try {
      await sendSerialMonitorLine(line, false, cleanPort, (ser) => {
        setSerialLines((prev) => [...prev.slice(-199), ser.data]);
      });
    } catch (err) {
      setSerialLines((prev) => [...prev, `# Send failed: ${String(err)}`]);
    }
  };

  const handleSaveProject = async () => {
    const state = blocklyRef.current?.getState() || {};
    const project: ProjectFile = {
      schemaVersion: 1,
      metadata: {
        name: 'ProtoFlash_Project',
        boardId: board.targetBoard,
        language: board.targetBoard === 'microbit' ? 'python' : 'cpp',
        fqbn: board.fqbn,
        port,
        baudRate: Number(baud) || 115200,
        updatedAt: new Date().toISOString(),
      },
      workspaceState: state,
    };
    const path = await saveProjectToDisk(project);
    if (path) toast.show(`Saved: ${path}`);
  };

  const handleOpenProject = async () => {
    const res = await openProjectFromDisk();
    if (!res) return;
    blocklyRef.current?.loadState(res.project.workspaceState || {});
    toast.show(`Opened: ${res.path}`);
  };

  const isBlocks = mode === 'blocks';
  const isBusy = flashStatus === 'Compiling' || flashStatus === 'Uploading';

  return (
    <div className="flex h-full flex-col bg-ink">
      {/* ---- Persistent Top Navbar (Clear, Labeled Controls) ---- */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-edge bg-panel px-4">
        {/* Left: Home + Active Mode */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg border border-edge bg-card px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-flame/60 hover:text-flame"
          >
            <House size={14} />
            Home
          </button>
          <span className="rounded-full bg-flame/15 px-3 py-1 text-[11px] font-bold text-flame">
            {MODE_BADGES[mode]}
          </span>
        </div>

        {/* Center: Labeled Board & Port Selectors */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400">Board:</span>
            <Dropdown
              value={board.name}
              options={boards.map((b) => b.name)}
              onChange={(name) => {
                const next = boards.find((b) => b.name === name);
                if (next) onBoardChange(next);
              }}
              className="w-40"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {isEsp32 && (
              <button
                type="button"
                onClick={() => setOtaMode((v) => !v)}
                title={otaMode ? 'Switch back to USB Serial Port' : 'Flash wirelessly via Wi-Fi OTA IP'}
                className={`flex h-8 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition ${
                  otaMode
                    ? 'border-flame/60 bg-flame/15 text-flame'
                    : 'border-edge bg-card text-slate-400 hover:border-flame/60 hover:text-flame'
                }`}
              >
                <Wifi size={12} />
                <span>{otaMode ? 'Wi-Fi OTA' : 'USB'}</span>
              </button>
            )}
            {otaMode && isEsp32 ? (
              <input
                type="text"
                value={otaIp}
                onChange={(e) => {
                  setOtaIp(e.target.value);
                  localStorage.setItem('protoflash_ota_ip', e.target.value);
                }}
                placeholder="ESP32 IP (e.g. 192.168.1.50)"
                className="h-8 w-44 rounded-lg border border-edge bg-card px-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-flame/60 focus:outline-none"
              />
            ) : (
              <>
                <span className="text-[11px] font-semibold text-slate-400">Port:</span>
                <Dropdown
                  value={port || 'No board plugged in'}
                  options={availablePorts.length > 0 ? availablePorts : ['No board plugged in']}
                  onChange={(val) => onPortChange(val === 'No board plugged in' ? '' : val)}
                  className="w-40"
                />
                <button
                  type="button"
                  onClick={() => void refreshPorts()}
                  title="Scan for plugged-in boards"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-card text-slate-400 transition hover:border-flame/60 hover:text-flame"
                >
                  <RefreshCw size={13} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: Create New Project (TinyML), Save, Open, Serial Monitor, and Verify & Flash */}
        <div className="flex items-center gap-2">
          {mode === 'ml' && (
            <button
              type="button"
              onClick={() => setMlModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-flame/50 bg-flame/10 px-3 py-1.5 text-xs font-semibold text-flame transition hover:bg-flame/20"
            >
              <Plus size={14} />
              <span>Create New Project</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setTutorialsOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-edge bg-card px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-flame/60 hover:text-flame"
            title="Browse pre-built projects & mini-projects"
          >
            <BookOpen size={14} />
            <span className="hidden lg:inline">Tutorials</span>
          </button>
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-edge bg-card px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-flame/60 hover:text-flame"
            title="Offline Embedded C++ AI Assistant (Llama / Qwen)"
          >
            <Bot size={14} />
            <span className="hidden lg:inline">AI Mode</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSaveProject()}
            className="flex items-center gap-1.5 rounded-lg border border-edge bg-card px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-flame/60 hover:text-flame"
          >
            <Save size={14} />
            <span className="hidden xl:inline">Save</span>
          </button>
          <button
            type="button"
            onClick={() => void handleOpenProject()}
            className="flex items-center gap-1.5 rounded-lg border border-edge bg-card px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-flame/60 hover:text-flame"
          >
            <FolderOpen size={14} />
            <span className="hidden xl:inline">Open</span>
          </button>
          <button
            type="button"
            onClick={() => setSerialOpen((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              serialOpen
                ? 'border-flame/60 bg-flame/10 text-flame'
                : 'border-edge bg-card text-slate-300 hover:border-flame/60 hover:text-flame'
            }`}
          >
            <Plug size={14} />
            <span className="hidden xl:inline">Serial Monitor</span>
          </button>
          <button
            type="button"
            onClick={() => void handleVerify()}
            disabled={isBusy}
            className="flex items-center gap-1.5 rounded-lg border border-flame/60 bg-flame/10 px-3 py-1.5 text-xs font-bold text-flame transition hover:bg-flame/20 disabled:opacity-60"
            title="Compile & verify code without flashing"
          >
            {isBusy && flashAction === 'Verify' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <ShieldCheck size={14} />
            )}
            <span>Verify</span>
          </button>
          <button
            type="button"
            onClick={() => void handleUpload()}
            disabled={isBusy}
            className="btn-flame flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold disabled:opacity-60"
            title="Compile & upload to board"
          >
            {isBusy && flashAction === 'Upload' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            <span>{isBusy && flashAction === 'Upload' ? `${flashStatus}…` : 'Upload'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-card text-slate-400 transition hover:border-flame/60 hover:text-flame"
          >
            <Settings size={15} />
          </button>
        </div>
      </header>

      {/* ---- Full-Width Main Body: Real Blockly OR Professional Code Editor ---- */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        {!isBlocks && (
          <div className="flex h-9 shrink-0 items-center justify-between border-b border-edge bg-panel/80 px-4">
            <div className="flex h-full items-center gap-2 border-t-2 border-t-flame bg-ink px-3.5 text-xs font-semibold text-slate-100">
              <FileCode2 size={13} className="text-flame" />
              <span>{mode === 'python' ? 'main.py' : 'sketch_main.ino'}</span>
            </div>
            {mode === 'ml' && (
              <span className="text-[11px] text-slate-400">
                Click <strong className="text-flame">Create New Project</strong> above to browse TinyML guides &amp; train models
              </span>
            )}
          </div>
        )}

        <div className="relative min-h-0 min-w-0 flex-1">
          {isBlocks ? (
            <BlocklyWorkspace
              ref={blocklyRef}
              theme={theme}
              targetBoard={board.targetBoard}
              language={board.targetBoard === 'microbit' ? 'python' : 'cpp'}
              initialState={makeDefaultCanvasState(board.name)}
              onCodeChange={(code) => setGeneratedCode(code)}
            />
          ) : (
            <CodeEditor
              code={textCode}
              lang={mode === 'python' ? 'python' : mode === 'ml' ? 'ml' : 'cpp'}
              onChange={setTextCode}
            />
          )}
        </div>

        {flashOpen && (
          <FlashOverlay
            board={board}
            port={activeTarget}
            actionLabel={flashAction}
            status={flashStatus}
            logs={flashLogs}
            onClose={() => setFlashOpen(false)}
          />
        )}
      </div>

      {serialOpen && (
        <SerialMonitor
          board={board}
          port={port}
          connected={serialConnected}
          baud={baud}
          lines={serialLines}
          onBaudChange={setBaud}
          onToggleConnect={() => void handleToggleSerialConnect()}
          onClear={() => setSerialLines([])}
          onSendLine={(line) => void handleSendSerial(line)}
        />
      )}

      {/* Professional IDE Status Bar */}
      <footer className="flex h-6 shrink-0 items-center justify-between border-t border-edge bg-panel px-4 text-[11px] text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${port ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            {board.name}
          </span>
          <span className="hidden font-mono text-[10px] text-slate-500 sm:inline">
            {board.fqbn}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span>{activeTarget ? activeTarget.split(' ')[0] : 'No Port'}</span>
          <span>{mode === 'python' || board.targetBoard === 'microbit' ? 'MicroPython' : 'Arduino C++'}</span>
          <span>UTF-8</span>
        </div>
      </footer>

      {/* TinyML Projects Modal (opened from "Create New Project") */}
      {mlModalOpen && (
        <Modal onClose={() => setMlModalOpen(false)} width="max-w-3xl">
          <div className="flex items-center justify-between border-b border-edge px-6 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-flame/15 text-flame">
                <Sparkles size={16} />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-100">
                  Create New TinyML Project ({board.name})
                </h2>
                <p className="text-xs text-slate-400">
                  Pick a TinyML platform or guide — opens directly in your browser
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMlModalOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-card hover:text-slate-200"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
            {HARDWARE_TINYML_PROJECTS.map((proj) => (
              <a
                key={proj.title}
                href={proj.url}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-edge bg-panel p-4 transition hover:border-flame/70 hover:shadow-[0_8px_24px_-8px_rgba(255,133,27,0.45)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100 group-hover:text-flame">
                      {proj.title}
                    </span>
                    <ExternalLink size={13} className="shrink-0 text-slate-500 group-hover:text-flame" />
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{proj.desc}</p>
                </div>
                <span className="mt-3 w-fit rounded-full bg-flame/10 px-2.5 py-0.5 text-[10px] font-semibold text-flame">
                  {proj.boardTag}
                </span>
              </a>
            ))}
          </div>
        </Modal>
      )}
      {/* Tutorials Modal (Pre-built Projects & Mini-Projects) */}
      {tutorialsOpen && (
        <Modal onClose={() => setTutorialsOpen(false)} width="max-w-3xl">
          <div className="flex items-center justify-between border-b border-edge px-6 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-flame/15 text-flame">
                <BookOpen size={16} />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-100">
                  Projects &amp; Mini-Projects ({board.name})
                </h2>
                <p className="text-xs text-slate-400">
                  Click any tutorial to load its {isBlocks ? 'blocks' : 'C++ sketch'} directly into your workspace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTutorialsOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-card hover:text-slate-200"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
            {TUTORIAL_PROJECTS.map((tut) => (
              <button
                key={tut.id}
                type="button"
                onClick={() => {
                  if (isBlocks) {
                    blocklyRef.current?.loadState(tut.blockState(board.name, board.ledPin));
                  } else {
                    setTextCode(tut.cppCode(board.name, board.ledPin));
                  }
                  setTutorialsOpen(false);
                  toast.show(`Loaded tutorial: ${tut.title}`);
                }}
                className="group flex flex-col justify-between rounded-xl border border-edge bg-panel p-4 text-left transition hover:border-flame/70 hover:shadow-[0_8px_24px_-8px_rgba(255,133,27,0.45)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100 group-hover:text-flame">
                      {tut.title}
                    </span>
                    <span className="rounded-full bg-flame/15 px-2 py-0.5 text-[10px] font-semibold text-flame">
                      {tut.level}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{tut.summary}</p>
                </div>
                <span className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {tut.category}
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {/* Local AI Mode Modal */}
      {aiOpen && (
        <LocalAiModal
          board={board}
          currentCode={isBlocks ? generatedCode : textCode}
          canApplyCode={!isBlocks}
          onApplyCode={(code) => {
            setTextCode(code);
            toast.show('Applied AI code to editor');
          }}
          onClose={() => setAiOpen(false)}
        />
      )}
    </div>
  );
}
