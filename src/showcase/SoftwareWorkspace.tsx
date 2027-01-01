import { useEffect, useRef, useState } from 'react';
import { ChevronRight, FolderOpen, House, Play, Save, SquareTerminal } from 'lucide-react';
import { LANG_BADGES, SOFTWARE_FILES, type SoftwareLang } from './data';
import { CodeEditor } from './CodeEditor';
import { useToast } from './ui';

interface SoftwareWorkspaceProps {
  lang: SoftwareLang;
  onBack: () => void;
}

export function SoftwareWorkspace({ lang, onBack }: SoftwareWorkspaceProps) {
  // Start on the file matching the clicked tile; fall back to main.py.
  const initialIdx = Math.max(
    0,
    SOFTWARE_FILES.findIndex((f) => f.lang === lang),
  );
  const [fileIdx, setFileIdx] = useState(initialIdx);
  const [code, setCode] = useState(SOFTWARE_FILES[initialIdx].code);
  const [terminal, setTerminal] = useState<string[]>(['# terminal ready — press Run to execute']);
  const [running, setRunning] = useState(false);
  const [cwdOpen, setCwdOpen] = useState(true);
  const toast = useToast();
  const timers = useRef<number[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  const file = SOFTWARE_FILES[fileIdx];

  // Switching files swaps the buffer (mock: unsaved edits are dropped).
  const selectFile = (idx: number) => {
    setFileIdx(idx);
    setCode(SOFTWARE_FILES[idx].code);
  };

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [terminal]);

  const run = () => {
    if (running) return;
    setRunning(true);
    setTerminal([`$ ${file.name === 'utils.cpp' ? 'g++ -Wall -o app utils.cpp && ./app' : `python ${file.name}`}`]);
    file.runOutput.forEach((line, i) => {
      const t = window.setTimeout(
        () => {
          setTerminal((prev) => [...prev, line]);
          if (i === file.runOutput.length - 1) setRunning(false);
        },
        350 * (i + 1),
      );
      timers.current.push(t);
    });
  };

  return (
    <div className="flex h-full flex-col bg-ink">
      {/* ---- Top toolbar ---- */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-edge bg-panel px-3">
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
            {LANG_BADGES[lang]}
          </span>
        </div>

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
            onClick={run}
            disabled={running}
            className="btn-flame flex items-center gap-1.5 rounded-lg px-5 py-1.5 text-xs font-bold disabled:opacity-60"
          >
            <Play size={14} />
            {running ? 'Running…' : 'Run'}
          </button>
        </div>
      </header>

      {/* ---- Body: explorer | editor ---- */}
      <div className="flex min-h-0 flex-1">
        {/* file explorer */}
        <aside className="flex w-52 shrink-0 flex-col border-r border-edge bg-panel">
          <p className="px-4 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Explorer
          </p>
          <button
            type="button"
            onClick={() => setCwdOpen((v) => !v)}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:text-slate-100"
          >
            <ChevronRight
              size={12}
              className={`transition-transform ${cwdOpen ? 'rotate-90' : ''}`}
            />
            PROTOFLASH-PROJECT
          </button>
          {cwdOpen && (
            <div className="flex flex-col pl-4 pr-2">
              {SOFTWARE_FILES.map((f, i) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => selectFile(i)}
                  className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${
                    i === fileIdx
                      ? 'bg-flame/10 text-flame'
                      : 'text-slate-400 hover:bg-card hover:text-slate-200'
                  }`}
                >
                  <SquareTerminal size={13} className="shrink-0" />
                  <span className="truncate">{f.name}</span>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* editor */}
        <div className="min-w-0 flex-1">
          {/* tab strip */}
          <div className="flex h-9 items-end border-b border-edge bg-panel px-2">
            <div className="flex items-center gap-2 rounded-t-md border-x border-t border-edge bg-ink px-3 py-1.5 text-xs text-slate-300">
              <SquareTerminal size={12} className="text-flame" />
              {file.name}
            </div>
          </div>
          <div className="h-[calc(100%-2.25rem)]">
            <CodeEditor code={code} lang={file.lang === 'cpp' ? 'cpp' : file.lang === 'ml' ? 'ml' : 'python'} onChange={setCode} />
          </div>
        </div>
      </div>

      {/* ---- Terminal ---- */}
      <div className="flex h-44 shrink-0 flex-col border-t border-edge bg-panel">
        <div className="flex items-center justify-between border-b border-edge px-4 py-1.5">
          <div className="flex items-center gap-2">
            <SquareTerminal size={14} className="text-flame" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Terminal
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTerminal([])}
            className="text-[11px] text-slate-500 transition hover:text-slate-300"
          >
            Clear
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2 font-mono text-[12px] leading-5">
          {terminal.map((l, i) => (
            <div
              key={i}
              className={
                l.startsWith('$')
                  ? 'text-flame'
                  : l.startsWith('#')
                    ? 'text-slate-600'
                    : l.includes('warning')
                      ? 'text-amber-400/90'
                      : 'text-slate-300'
              }
            >
              {l}
            </div>
          ))}
          {running && <div className="text-slate-500">…</div>}
          <div ref={endRef} />
        </div>
      </div>
    </div>
  );
}
