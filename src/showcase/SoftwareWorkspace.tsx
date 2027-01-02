import { useEffect, useRef, useState } from 'react';
import {
  BrainCircuit,
  Camera,
  ChevronRight,
  Download,
  FolderOpen,
  House,
  Play,
  Save,
  Settings,
  Sparkles,
  SquareTerminal,
  Upload,
} from 'lucide-react';
import {
  LANG_BADGES,
  SOFTWARE_FILES,
  SOFTWARE_ML_TEMPLATES,
  type SoftwareLang,
  type SoftwareMlTemplate,
} from './data';
import { CodeEditor } from './CodeEditor';
import { useToast } from './ui';

function SoftwareMlStudio({
  onBack,
  onOpenSettings,
}: {
  onBack: () => void;
  onOpenSettings: () => void;
}) {
  const [stage, setStage] = useState<'create' | 'downloading' | 'studio'>('create');
  const [projectName, setProjectName] = useState('My ML Classifier');
  const [selectedTpl, setSelectedTpl] = useState<SoftwareMlTemplate>(SOFTWARE_ML_TEMPLATES[0]);
  const [dlPercent, setDlPercent] = useState(0);
  const [dlStep, setDlStep] = useState<'downloading' | 'extracting'>('downloading');
  const [class1Count, setClass1Count] = useState(12);
  const [class2Count, setClass2Count] = useState(10);
  const [runtime, setRuntime] = useState<'py' | 'js'>('py');
  const [trained, setTrained] = useState(false);
  const [training, setTraining] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (stage !== 'downloading') return undefined;
    setDlPercent(0);
    setDlStep('downloading');
    const iv = window.setInterval(() => {
      setDlPercent((prev) => {
        if (prev >= 100) {
          window.clearInterval(iv);
          setDlStep('extracting');
          window.setTimeout(() => setStage('studio'), 950);
          return 100;
        }
        return Math.min(100, prev + 8 + Math.random() * 10);
      });
    }, 120);
    return () => window.clearInterval(iv);
  }, [stage]);

  const handleTrain = () => {
    if (training) return;
    setTraining(true);
    window.setTimeout(() => {
      setTraining(false);
      setTrained(true);
      toast.show(`Model trained with ${runtime === 'py' ? 'Python' : 'TensorFlow.js'}!`);
    }, 1100);
  };

  return (
    <div className="relative flex h-full flex-col bg-ink">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-edge bg-panel px-4">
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
            Machine Learning
          </span>
          {stage === 'studio' && (
            <span className="text-xs font-semibold text-slate-300">
              · {projectName} ({selectedTpl.title})
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {stage === 'studio' && (
            <button
              type="button"
              onClick={() => toast.show('Model exported!')}
              disabled={!trained}
              className="btn-flame flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold disabled:opacity-45"
            >
              <Download size={14} />
              Export Model
            </button>
          )}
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

      {stage === 'create' && (
        <main className="flex flex-1 items-center justify-center overflow-auto p-6">
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-edge bg-card shadow-xl">
            <div className="border-b border-edge bg-panel px-6 py-4">
              <h2 className="text-base font-bold text-slate-100">Create New ML Project</h2>
              <p className="text-xs text-slate-400">
                Choose a project type — ProtoFlash downloads the required Python/JS ML dependencies automatically.
              </p>
            </div>
            <div className="space-y-5 p-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-400">
                  Project Name
                </label>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full rounded-lg border border-edge bg-panel px-3 py-2 text-sm text-slate-100 focus:border-flame focus:outline-none"
                />
              </div>
              <div>
                <p className="mb-2.5 text-xs font-semibold text-slate-400">Select Project Type</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {SOFTWARE_ML_TEMPLATES.map((tpl) => {
                    const active = tpl.id === selectedTpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTpl(tpl)}
                        className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition ${
                          active
                            ? 'border-flame bg-panel shadow-[0_0_20px_-8px_rgba(255,133,27,0.5)]'
                            : 'border-edge bg-panel/60 hover:border-slate-500'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <BrainCircuit size={18} style={{ color: tpl.accent }} />
                          <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] text-slate-400">
                            {tpl.depsSize}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-slate-100">{tpl.title}</span>
                        <span className="text-[11px] text-slate-400">{tpl.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStage('downloading')}
                  className="btn-flame rounded-lg px-5 py-2 text-xs font-bold"
                >
                  Create Project
                </button>
              </div>
            </div>
          </div>
        </main>
      )}

      {stage === 'downloading' && (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-edge bg-card shadow-2xl">
            <div className="bg-gradient-to-r from-flame-start to-flame-end px-5 py-3 text-center text-sm font-bold text-panel">
              Downloading Dependencies
            </div>
            <div className="flex flex-col items-center gap-4 p-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-flame/15 text-flame">
                <Download size={28} />
              </div>
              {dlStep === 'downloading' ? (
                <>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-flame-start to-flame-end transition-all duration-150"
                      style={{ width: `${dlPercent}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400">
                    Downloading Resources — {Math.round(dlPercent)}% ({selectedTpl.depsSize})
                  </p>
                </>
              ) : (
                <p className="text-xs font-semibold text-slate-200">
                  Extracting Python ML dependencies… Hold your horses!
                </p>
              )}
              <button
                type="button"
                onClick={() => setStage('create')}
                className="rounded-lg border border-edge px-4 py-1.5 text-xs font-semibold text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'studio' && (
        <main className="canvas-grid flex flex-1 items-center justify-center overflow-auto p-6">
          <div className="grid w-full max-w-5xl grid-cols-1 items-center gap-6 lg:grid-cols-3">
            {/* Column 1: Class 1 & Class 2 */}
            <div className="flex flex-col gap-4">
              <div className="overflow-hidden rounded-xl border border-edge bg-card shadow-lg">
                <div className="bg-rose-500 px-4 py-2 text-xs font-bold text-white">Class 1</div>
                <div className="flex items-center justify-between p-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setClass1Count((c) => c + 1)}
                      className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-edge bg-panel px-3 py-2 text-[11px] text-slate-300 hover:border-flame"
                    >
                      <Upload size={14} /> Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setClass1Count((c) => c + 3)}
                      className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-edge bg-panel px-3 py-2 text-[11px] text-slate-300 hover:border-flame"
                    >
                      <Camera size={14} /> Webcam
                    </button>
                  </div>
                  <span className="text-xs font-semibold text-slate-400">
                    {class1Count} samples
                  </span>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-edge bg-card shadow-lg">
                <div className="bg-emerald-500 px-4 py-2 text-xs font-bold text-white">Class 2</div>
                <div className="flex items-center justify-between p-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setClass2Count((c) => c + 1)}
                      className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-edge bg-panel px-3 py-2 text-[11px] text-slate-300 hover:border-flame"
                    >
                      <Upload size={14} /> Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setClass2Count((c) => c + 3)}
                      className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-edge bg-panel px-3 py-2 text-[11px] text-slate-300 hover:border-flame"
                    >
                      <Camera size={14} /> Webcam
                    </button>
                  </div>
                  <span className="text-xs font-semibold text-slate-400">
                    {class2Count} samples
                  </span>
                </div>
              </div>
            </div>

            {/* Column 2: Training Node */}
            <div className="overflow-hidden rounded-xl border border-edge bg-card shadow-xl">
              <div className="flex items-center justify-between bg-panel px-4 py-2.5 border-b border-edge">
                <span className="text-xs font-bold text-slate-100">Training</span>
                <div className="flex rounded-md border border-edge bg-ink p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setRuntime('py')}
                    className={`rounded px-2 py-0.5 ${runtime === 'py' ? 'bg-flame text-panel' : 'text-slate-400'}`}
                  >
                    Python
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuntime('js')}
                    className={`rounded px-2 py-0.5 ${runtime === 'js' ? 'bg-flame text-panel' : 'text-slate-400'}`}
                  >
                    JS
                  </button>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 p-5">
                <button
                  type="button"
                  onClick={handleTrain}
                  disabled={training}
                  className="btn-flame flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold"
                >
                  <Sparkles size={14} />
                  {training ? 'Training Model…' : 'Train Model'}
                </button>
                <p className="text-[11px] text-slate-400">
                  {class1Count + class2Count} total samples ready
                </p>
              </div>
            </div>

            {/* Column 3: Testing Node */}
            <div className="overflow-hidden rounded-xl border border-edge bg-card shadow-xl">
              <div className="border-b border-edge bg-panel px-4 py-2.5 text-xs font-bold text-slate-100">
                Testing
              </div>
              <div className="p-5">
                {trained ? (
                  <div className="space-y-2.5">
                    <div>
                      <div className="mb-1 flex justify-between text-xs font-semibold">
                        <span className="text-rose-400">Class 1</span>
                        <span className="text-slate-200">94%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-ink">
                        <div className="h-full w-[94%] bg-rose-500" />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-xs font-semibold">
                        <span className="text-emerald-400">Class 2</span>
                        <span className="text-slate-200">6%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-ink">
                        <div className="h-full w-[6%] bg-emerald-500" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-xs text-slate-400">
                    Train the model first to test live predictions here.
                  </p>
                )}
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}

interface SoftwareWorkspaceProps {
  lang: SoftwareLang;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function SoftwareWorkspace({ lang, onBack, onOpenSettings }: SoftwareWorkspaceProps) {
  if (lang === 'ml') {
    return <SoftwareMlStudio onBack={onBack} onOpenSettings={onOpenSettings} />;
  }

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
            onClick={() => toast.show('Select a file from Explorer')}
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
