import {
  ArrowRight,
  BrainCircuit,
  Braces,
  Cpu,
  Puzzle,
  Settings,
  SquareTerminal,
} from 'lucide-react';

// The real app's BrandMark is user WIP — the showcase draws its own wordmark.

interface HomeScreenProps {
  onHardwareTile: (mode: 'blocks' | 'python' | 'cpp' | 'ml') => void;
  onSoftwareTile: (lang: 'python' | 'cpp' | 'ml') => void;
  onOpenSettings: () => void;
}

interface TileProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}

function Tile({ icon, title, desc, onClick }: TileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-start gap-3 rounded-xl border border-edge bg-panel p-4 text-left transition duration-150 hover:border-flame/60 hover:bg-[#1E2330] hover:shadow-[0_0_24px_-8px_rgba(255,133,27,0.45)] focus:border-flame focus:outline-none"
    >
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-flame-start/20 to-flame-end/20 text-flame transition group-hover:from-flame-start/30 group-hover:to-flame-end/30">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
          {title}
          <ArrowRight
            size={13}
            className="text-slate-600 opacity-0 transition group-hover:translate-x-0.5 group-hover:text-flame group-hover:opacity-100"
          />
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">{desc}</span>
      </span>
    </button>
  );
}

function CardHeader({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-flame-start to-flame-end text-panel">
        {icon}
      </span>
      <div>
        <h2 className="text-base font-bold text-slate-100">{title}</h2>
        <p className="text-xs text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
}

export function HomeScreen({ onHardwareTile, onSoftwareTile, onOpenSettings }: HomeScreenProps) {
  return (
    <div className="flex h-full flex-col bg-ink">
      {/* Top header bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-edge bg-panel px-4">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-card text-slate-400 transition hover:border-flame/60 hover:text-flame focus:border-flame focus:outline-none"
        >
          <Settings size={16} />
        </button>

        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2">
          <p className="text-sm tracking-wide text-slate-400">
            ProtoFlash — <span className="text-slate-300">Fast Prototyping IDE</span>
          </p>
        </div>

        {/* Logo wordmark */}
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-flame-start to-flame-end">
            <Cpu size={17} className="text-panel" />
          </span>
          <span className="text-flame-grad text-lg font-extrabold tracking-tight">ProtoFlash</span>
        </div>
      </header>

      {/* Center layout — two side-by-side container cards */}
      <main className="flex flex-1 items-center justify-center overflow-auto p-8">
        <div className="grid w-full max-w-5xl grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Hardware Programming */}
          <section className="rounded-2xl border border-edge bg-card p-6 shadow-xl shadow-black/20">
            <CardHeader
              icon={<Cpu size={20} />}
              title="Hardware Programming"
              subtitle="Flash firmware onto microcontrollers"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Block-Based column */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Block-Based
                </p>
                <Tile
                  icon={<Puzzle size={17} />}
                  title="Blocks"
                  desc="Visual drag-and-drop logic"
                  onClick={() => onHardwareTile('blocks')}
                />
              </div>

              {/* Text-Based column */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Text-Based
                </p>
                <div className="flex flex-col gap-3">
                  <Tile
                    icon={<Braces size={17} />}
                    title="Python / MicroPython"
                    desc="Script hardware in Python"
                    onClick={() => onHardwareTile('python')}
                  />
                  <Tile
                    icon={<SquareTerminal size={17} />}
                    title="Embedded C++"
                    desc="Arduino-style sketch coding"
                    onClick={() => onHardwareTile('cpp')}
                  />
                  <Tile
                    icon={<BrainCircuit size={17} />}
                    title="Machine Learning (TinyML)"
                    desc="Run models on-device"
                    onClick={() => onHardwareTile('ml')}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Software Programming */}
          <section className="rounded-2xl border border-edge bg-card p-6 shadow-xl shadow-black/20">
            <CardHeader
              icon={<Braces size={20} />}
              title="Software Programming"
              subtitle="Write & run code on your computer"
            />
            <div className="flex flex-col gap-3">
              <Tile
                icon={<Braces size={17} />}
                title="Python"
                desc="Scripts, automation & data work"
                onClick={() => onSoftwareTile('python')}
              />
              <Tile
                icon={<SquareTerminal size={17} />}
                title="Embedded C++"
                desc="Native C++ with a live terminal"
                onClick={() => onSoftwareTile('cpp')}
              />
              <Tile
                icon={<BrainCircuit size={17} />}
                title="Machine Learning (ML)"
                desc="Train & evaluate models locally"
                onClick={() => onSoftwareTile('ml')}
              />
            </div>
          </section>
        </div>
      </main>

      {/* Footer hint */}
      <footer className="shrink-0 border-t border-edge bg-panel px-4 py-2 text-center text-[11px] text-slate-500">
        Click any card to jump straight in — no project setup needed.
      </footer>
    </div>
  );
}
