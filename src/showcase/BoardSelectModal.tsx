import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, RefreshCw, X, Zap } from 'lucide-react';
import { fetchSerialPorts } from '../services/ideBridge';
import {
  BOARD_FAMILIES,
  BOARDS,
  type Board,
  type BoardFamilyId,
  type BoardIconKey,
  type HardwareMode,
} from './data';
import { Dropdown, Modal } from './ui';

function BoardPcbArt({ kind }: { kind: BoardIconKey }) {
  switch (kind) {
    case 'cpu': // ESP32
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none">
          <rect x="14" y="10" width="92" height="52" rx="6" fill="#181B24" stroke="#FF851B" strokeWidth="1.5" />
          <rect x="68" y="16" width="30" height="40" rx="3" fill="#94A3B8" />
          <rect x="74" y="22" width="18" height="28" rx="1.5" fill="#CBD5E1" />
          <rect x="26" y="22" width="26" height="28" rx="2" fill="#0F1117" stroke="#475569" strokeWidth="1" />
          <path d="M32 30h14M32 36h14M32 42h14" stroke="#FFB800" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="28" width="10" height="16" rx="2" fill="#CBD5E1" />
          <circle cx="58" cy="20" r="2.5" fill="#EF4444" />
          <circle cx="58" cy="52" r="2.5" fill="#38BDF8" />
        </svg>
      );
    case 'circuit': // Arduino Uno
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none">
          <rect x="14" y="10" width="92" height="52" rx="5" fill="#0F766E" stroke="#2DD4BF" strokeWidth="1.5" />
          <rect x="8" y="18" width="14" height="16" rx="2" fill="#CBD5E1" />
          <rect x="10" y="42" width="12" height="12" rx="2" fill="#1E293B" />
          <rect x="38" y="30" width="44" height="14" rx="2" fill="#0F172A" />
          <rect x="28" y="13" width="62" height="5" rx="1" fill="#0F172A" />
          <rect x="28" y="54" width="62" height="5" rx="1" fill="#0F172A" />
          <circle cx="94" cy="24" r="3" fill="#FBBF24" />
        </svg>
      );
    case 'microchip': // Arduino Nano
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none">
          <rect x="20" y="18" width="80" height="36" rx="4" fill="#1D4ED8" stroke="#60A5FA" strokeWidth="1.5" />
          <rect x="12" y="28" width="12" height="16" rx="2" fill="#CBD5E1" />
          <rect x="52" y="28" width="16" height="16" rx="2" fill="#0F172A" transform="rotate(45 60 36)" />
          <rect x="26" y="20" width="68" height="3.5" rx="1" fill="#FBBF24" />
          <rect x="26" y="48.5" width="68" height="3.5" rx="1" fill="#FBBF24" />
          <circle cx="88" cy="36" r="3.5" fill="#E2E8F0" />
        </svg>
      );
    case 'grid': // micro:bit
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none">
          <rect x="14" y="10" width="92" height="52" rx="8" fill="#1E1B4B" stroke="#A78BFA" strokeWidth="1.5" />
          <circle cx="28" cy="35" r="6" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="92" cy="35" r="6" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
          <g fill="#EF4444">
            <rect x="46" y="20" width="4" height="4" rx="0.8" />
            <rect x="52" y="20" width="4" height="4" rx="0.8" />
            <rect x="64" y="20" width="4" height="4" rx="0.8" />
            <rect x="70" y="20" width="4" height="4" rx="0.8" />
            <rect x="46" y="26" width="4" height="4" rx="0.8" />
            <rect x="58" y="26" width="4" height="4" rx="0.8" />
            <rect x="70" y="26" width="4" height="4" rx="0.8" />
            <rect x="49" y="32" width="4" height="4" rx="0.8" />
            <rect x="67" y="32" width="4" height="4" rx="0.8" />
            <rect x="58" y="38" width="4" height="4" rx="0.8" />
          </g>
          <rect x="22" y="54" width="76" height="6" rx="1.5" fill="#FBBF24" />
        </svg>
      );
    case 'zap':
    default:
      return (
        <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none">
          <rect x="34" y="14" width="52" height="44" rx="6" fill="#18181B" stroke="#FFB800" strokeWidth="1.5" />
          <rect x="26" y="28" width="12" height="16" rx="2" fill="#CBD5E1" />
          <rect x="48" y="22" width="26" height="28" rx="3" fill="#94A3B8" />
          <rect x="38" y="16" width="44" height="3.5" rx="1" fill="#FBBF24" />
          <rect x="38" y="52.5" width="44" height="3.5" rx="1" fill="#FBBF24" />
          <circle cx="43" cy="24" r="2.5" fill="#FF851B" />
        </svg>
      );
  }
}

interface BoardSelectModalProps {
  mode: HardwareMode;
  onCancel: () => void;
  onContinue: (board: Board, port: string) => void;
}

export function BoardSelectModal({ mode, onCancel, onContinue }: BoardSelectModalProps) {
  const visibleFamilies =
    mode === 'ml'
      ? BOARD_FAMILIES.filter((f) => f.id === 'esp32-family')
      : BOARD_FAMILIES;

  const [familyId, setFamilyId] = useState<BoardFamilyId>(visibleFamilies[0].id);
  const [variantModalOpen, setVariantModalOpen] = useState<boolean>(mode === 'ml');

  const variantsForFamily = BOARDS.filter(
    (b) => b.familyId === familyId && (mode !== 'ml' || b.tinyMLCapable)
  );

  const [selectedBoardId, setSelectedBoardId] = useState<string>(
    variantsForFamily[0]?.id ?? BOARDS[0].id
  );
  const [ports, setPorts] = useState<string[]>([]);
  const [port, setPort] = useState<string>('');

  const loadPorts = async () => {
    try {
      const list = await fetchSerialPorts(false);
      const names = list.map((p) => p.portName);
      setPorts(names);
      if (names.length > 0 && !names.includes(port)) {
        setPort(names[0]);
      }
    } catch {
      setPorts([]);
    }
  };

  useEffect(() => {
    void loadPorts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClickFamily = (nextFamilyId: BoardFamilyId) => {
    setFamilyId(nextFamilyId);
    const nextVariants = BOARDS.filter(
      (b) => b.familyId === nextFamilyId && (mode !== 'ml' || b.tinyMLCapable)
    );
    if (nextVariants[0]) {
      setSelectedBoardId(nextVariants[0].id);
    }
    if (nextVariants.length > 1) {
      setVariantModalOpen(true);
    }
  };

  const activeFamily = visibleFamilies.find((f) => f.id === familyId) ?? visibleFamilies[0];
  const activeBoard =
    variantsForFamily.find((b) => b.id === selectedBoardId) ?? variantsForFamily[0] ?? BOARDS[0];

  // Second Modal: Variant / Bootloader Selection (for ESP32 or Arduino Nano)
  if (variantModalOpen && variantsForFamily.length > 1) {
    return (
      <Modal onClose={onCancel} width="max-w-2xl">
        <div className="flex items-center justify-between border-b border-edge px-6 py-4">
          <div className="flex items-center gap-3">
            {mode !== 'ml' && (
              <button
                type="button"
                onClick={() => setVariantModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-panel text-slate-300 transition hover:border-flame/60 hover:text-flame"
                title="Back to boards"
              >
                <ArrowLeft size={15} />
              </button>
            )}
            <div>
              <h2 className="text-base font-bold text-slate-100">
                {activeFamily.variantPrompt || `Select ${activeFamily.name} Model`}
              </h2>
              <p className="text-xs text-slate-400">
                Choose your exact {activeFamily.name} variant and COM port
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-card hover:text-slate-200"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-5">
          <div
            className={`grid gap-3 ${
              variantsForFamily.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {variantsForFamily.map((v) => {
              const isSelected = v.id === activeBoard.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedBoardId(v.id)}
                  className={`relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition duration-150 ${
                    isSelected
                      ? 'border-flame bg-[#1E2330] shadow-[0_0_24px_-8px_rgba(255,133,27,0.55)]'
                      : 'border-edge bg-panel hover:border-slate-500'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-flame-start to-flame-end">
                      <Check size={12} className="text-panel" />
                    </span>
                  )}
                  <div className="flex w-full items-center justify-center rounded-lg bg-ink/70 py-2">
                    <BoardPcbArt kind={v.icon} />
                  </div>
                  <span className="text-sm font-bold text-slate-100">{v.variantLabel}</span>
                  <span className="text-[11px] leading-snug text-slate-400">{v.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex items-center gap-3">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              COM Port
            </label>
            <Dropdown
              value={port || 'No board detected'}
              options={ports.length > 0 ? ports : ['No board detected']}
              onChange={(val) => setPort(val === 'No board detected' ? '' : val)}
              className="w-56"
            />
            <button
              type="button"
              onClick={() => void loadPorts()}
              title="Refresh COM Ports"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-panel text-slate-400 transition hover:border-flame/60 hover:text-flame"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-edge px-6 py-4">
          {mode !== 'ml' ? (
            <button
              type="button"
              onClick={() => setVariantModalOpen(false)}
              className="flex items-center gap-1.5 rounded-lg border border-edge px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
            >
              <ArrowLeft size={14} />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-edge px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={() => onContinue(activeBoard, port)}
            className="btn-flame flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-bold"
          >
            <Zap size={15} />
            Continue with {activeBoard.name}
          </button>
        </div>
      </Modal>
    );
  }

  // First Modal: Board Family Selection
  return (
    <Modal onClose={onCancel} width="max-w-3xl">
      <div className="flex items-center justify-between border-b border-edge px-6 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-100">Select your board</h2>
          <p className="text-xs text-slate-400">
            Pick a board family (ESP32 &amp; Arduino Nano will ask for model / bootloader next)
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-card hover:text-slate-200"
        >
          <X size={16} />
        </button>
      </div>

      <div className="px-6 py-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {visibleFamilies.map((fam) => {
            const active = fam.id === familyId;
            const hasSubVariants = Boolean(fam.variantPrompt);
            return (
              <button
                key={fam.id}
                type="button"
                onClick={() => handleClickFamily(fam.id)}
                className={`relative flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition duration-150 ${
                  active
                    ? 'border-flame bg-[#1E2330] shadow-[0_0_24px_-8px_rgba(255,133,27,0.55)]'
                    : 'border-edge bg-panel hover:border-slate-500'
                }`}
              >
                {active && !hasSubVariants && (
                  <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-flame-start to-flame-end">
                    <Check size={12} className="text-panel" />
                  </span>
                )}
                {hasSubVariants && (
                  <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-card text-flame">
                    <ChevronRight size={13} />
                  </span>
                )}
                <div className="flex w-full items-center justify-center rounded-lg bg-ink/70 py-2">
                  <BoardPcbArt kind={fam.icon} />
                </div>
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100">{fam.name}</span>
                  <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-mono text-slate-400">
                    {fam.voltage}
                  </span>
                </div>
                <span className="text-[11px] leading-snug text-slate-400">{fam.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center gap-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            COM Port
          </label>
          <Dropdown
            value={port || 'No board detected'}
            options={ports.length > 0 ? ports : ['No board detected']}
            onChange={(val) => setPort(val === 'No board detected' ? '' : val)}
            className="w-56"
          />
          <button
            type="button"
            onClick={() => void loadPorts()}
            title="Refresh COM Ports"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-panel text-slate-400 transition hover:border-flame/60 hover:text-flame"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-edge px-6 py-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-edge px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            if (variantsForFamily.length > 1) {
              setVariantModalOpen(true);
            } else {
              onContinue(activeBoard, port);
            }
          }}
          className="btn-flame flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-bold"
        >
          <Zap size={15} />
          {variantsForFamily.length > 1
            ? `Choose ${activeFamily.name} Model`
            : `Continue with ${activeBoard.name}`}
        </button>
      </div>
    </Modal>
  );
}
