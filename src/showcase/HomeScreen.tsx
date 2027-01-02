import { Settings } from 'lucide-react';

interface HomeScreenProps {
  theme: 'light' | 'dark';
  onHardwareTile: (mode: 'blocks' | 'python' | 'cpp' | 'ml') => void;
  onSoftwareTile: (lang: 'python' | 'cpp' | 'ml') => void;
  onOpenSettings: () => void;
}

function BlocksSvg() {
  return (
    <svg viewBox="0 0 64 56" className="h-12 w-14" fill="none">
      <path
        d="M10 8h14l3 4h10l3-4h14a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H40l-3 4H27l-3-4H10a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z"
        fill="#EC4899"
      />
      <path
        d="M10 28h14l3 4h10l3-4h14a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V32a4 4 0 0 1 4-4Z"
        fill="#F472B6"
      />
    </svg>
  );
}

function PythonSvg() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none">
      <path
        d="M31.5 10C21 10 22 14.5 22 14.5v6h10v2H16s-7-.8-7 9.5 6.2 9.8 6.2 9.8H20v-5s-.3-6 5.9-6h9.6s5.5.1 5.5-5.3V15.5S41.8 10 31.5 10Zm-5.4 3.4a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8Z"
        fill="#3B82F6"
      />
      <path
        d="M32.5 54C43 54 42 49.5 42 49.5v-6H32v-2h16s7 .8 7-9.5-6.2-9.8-6.2-9.8H44v5s.3 6-5.9 6h-9.6s-5.5-.1-5.5 5.3v10S22.2 54 32.5 54Zm5.4-3.4a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8Z"
        fill="#FBBF24"
      />
    </svg>
  );
}

function CppSvg() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none">
      <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" fill="#0EA5E9" />
      <path d="M32 21a11 11 0 1 0 0 22" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
      <path d="M39 32h7M42.5 28.5v7M48 32h6M51 29v6" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function TinyMlSvg() {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none">
      <path
        d="M24 14a7 7 0 0 0-7 7v1a6 6 0 0 0-3 11 6 6 0 0 0 3 11v1a7 7 0 0 0 14 0V19a7 7 0 0 0-7-5Z"
        stroke="#A855F7"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M40 14a7 7 0 0 1 7 7v1a6 6 0 0 1 3 11 6 6 0 0 1-3 11v1a7 7 0 0 1-14 0V19a7 7 0 0 1 7-5Z"
        stroke="#EC4899"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="26" r="2.2" fill="#FFB800" />
      <circle cx="40" cy="36" r="2.2" fill="#FFB800" />
    </svg>
  );
}

function TerminalCppSvg() {
  return (
    <svg viewBox="0 0 64 64" className="h-11 w-11" fill="none">
      <rect x="8" y="12" width="48" height="40" rx="8" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.5" />
      <path d="M20 26l8 6-8 6M32 38h12" stroke="#FFB800" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface LauncherTileProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
  tag?: string;
  onClick: () => void;
}

function LauncherTile({ icon, title, desc, tag, onClick }: LauncherTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex w-full flex-col items-center justify-center rounded-xl border border-edge bg-panel px-4 py-5 text-center transition duration-150 hover:-translate-y-0.5 hover:border-flame/70 hover:bg-[#1E2330] hover:shadow-[0_10px_28px_-10px_rgba(255,133,27,0.45)] focus:border-flame focus:outline-none"
    >
      {tag && (
        <span className="absolute right-2.5 top-2.5 rounded-full bg-flame/15 px-2 py-0.5 text-[10px] font-semibold text-flame">
          {tag}
        </span>
      )}
      <div className="mb-3 flex h-12 items-center justify-center transition-transform duration-150 group-hover:scale-105">
        {icon}
      </div>
      <h3 className="text-sm font-bold text-slate-100">{title}</h3>
      <p className="mt-1 text-[11px] leading-snug text-slate-400">{desc}</p>
    </button>
  );
}

export function HomeScreen({
  theme,
  onHardwareTile,
  onSoftwareTile,
  onOpenSettings,
}: HomeScreenProps) {
  return (
    <div className="flex h-full flex-col bg-ink">
      {/* Top header bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-edge bg-panel px-5">
        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-card text-slate-400 transition hover:border-flame/60 hover:text-flame focus:border-flame focus:outline-none"
        >
          <Settings size={16} />
        </button>

        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2">
          <p className="text-sm font-medium tracking-wide text-slate-400">
            ProtoFlash — <span className="text-slate-200">Fast Prototyping IDE</span>
          </p>
        </div>

        <div
          className={`flex items-center rounded-xl transition ${
            theme === 'light' ? 'bg-[#161922] px-3 py-1 shadow-sm' : ''
          }`}
        >
          <img
            src="/protoflash-logo.png"
            alt="ProtoFlash"
            className="h-8 w-auto object-contain"
          />
        </div>
      </header>

      {/* PictoBlox-inspired centered launcher board */}
      <main className="flex flex-1 items-center justify-center overflow-auto p-6">
        <div className="w-full max-w-5xl overflow-hidden rounded-3xl border border-edge bg-card shadow-2xl shadow-black/40">
          {/* Header strip */}
          <div className="border-b border-edge bg-panel px-6 py-4 text-center">
            <h1 className="text-lg font-bold tracking-tight text-slate-100">
              What would you like to do?
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-5 p-6 lg:grid-cols-2">
            {/* Left Vertical Column: Hardware */}
            <section className="flex flex-col gap-4 rounded-2xl border border-edge/80 bg-ink/50 p-5">
              <div className="border-b border-edge/80 pb-3 text-center">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                  Hardware
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Program &amp; flash microcontrollers
                </p>
              </div>

              <div>
                <p className="mb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Block Coding
                </p>
                <LauncherTile
                  icon={<BlocksSvg />}
                  title="Blocks"
                  tag="Beginner"
                  desc="Code by stacking puzzle-shaped blocks."
                  onClick={() => onHardwareTile('blocks')}
                />
              </div>

              <div>
                <p className="mb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Text Based Coding
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  <LauncherTile
                    icon={<PythonSvg />}
                    title="Python / MicroPython"
                    desc="Script microcontrollers."
                    onClick={() => onHardwareTile('python')}
                  />
                  <LauncherTile
                    icon={<CppSvg />}
                    title="Embedded C++"
                    desc="Arduino & ESP32 sketches."
                    onClick={() => onHardwareTile('cpp')}
                  />
                  <LauncherTile
                    icon={<TinyMlSvg />}
                    title="TinyML"
                    desc="On-device ML projects."
                    onClick={() => onHardwareTile('ml')}
                  />
                </div>
              </div>
            </section>

            {/* Right Vertical Column: Software */}
            <section className="flex flex-col gap-4 rounded-2xl border border-edge/80 bg-ink/50 p-5">
              <div className="border-b border-edge/80 pb-3 text-center">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                  Software
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Build &amp; run code on your computer
                </p>
              </div>

              <div className="grid flex-1 grid-cols-1 gap-3">
                <LauncherTile
                  icon={<PythonSvg />}
                  title="Python"
                  desc="Scripts, automation & data work."
                  onClick={() => onSoftwareTile('python')}
                />
                <LauncherTile
                  icon={<TerminalCppSvg />}
                  title="Embedded C++"
                  desc="Native C++ with a live terminal."
                  onClick={() => onSoftwareTile('cpp')}
                />
                <LauncherTile
                  icon={<TinyMlSvg />}
                  title="Machine Learning (ML)"
                  desc="Train & evaluate models locally."
                  onClick={() => onSoftwareTile('ml')}
                />
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
