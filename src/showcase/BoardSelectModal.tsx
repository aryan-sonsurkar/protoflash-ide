import { useState } from 'react';
import { Check, Cpu, CircuitBoard, Grid3x3, Microchip, Zap, X, Zap as Flash } from 'lucide-react';
import { BOARDS, COM_PORTS, type Board, type BoardIconKey } from './data';
import { Dropdown, Modal } from './ui';

const BOARD_ICONS: Record<BoardIconKey, React.ReactNode> = {
  cpu: <Cpu size={20} />,
  circuit: <CircuitBoard size={20} />,
  microchip: <Microchip size={20} />,
  grid: <Grid3x3 size={20} />,
  zap: <Zap size={20} />,
};

interface BoardSelectModalProps {
  onCancel: () => void;
  onContinue: (board: Board, port: string) => void;
}

export function BoardSelectModal({ onCancel, onContinue }: BoardSelectModalProps) {
  const [selected, setSelected] = useState<string>(BOARDS[0].id);
  const [port, setPort] = useState<string>(COM_PORTS[0]);

  return (
    <Modal onClose={onCancel} width="max-w-3xl">
      <div className="flex items-center justify-between border-b border-edge px-6 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-100">Select your board</h2>
          <p className="text-xs text-slate-400">Pick a microcontroller and port to continue</p>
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
        {/* 5 MCU cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BOARDS.map((b) => {
            const active = b.id === selected;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelected(b.id)}
                className={`relative flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition duration-150 ${
                  active
                    ? 'border-flame bg-[#1E2330] shadow-[0_0_24px_-8px_rgba(255,133,27,0.55)]'
                    : 'border-edge bg-panel hover:border-slate-500'
                }`}
              >
                {active && (
                  <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-flame-start to-flame-end">
                    <Check size={12} className="text-panel" />
                  </span>
                )}
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    active ? 'bg-flame/15 text-flame' : 'bg-card text-slate-400'
                  }`}
                >
                  {BOARD_ICONS[b.icon]}
                </span>
                <span className="text-sm font-semibold text-slate-100">{b.name}</span>
                <span className="text-[11px] leading-snug text-slate-500">{b.desc}</span>
              </button>
            );
          })}
        </div>

        {/* COM port dropdown */}
        <div className="mt-5 flex items-center gap-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            COM Port
          </label>
          <Dropdown
            value={port}
            options={COM_PORTS}
            onChange={setPort}
            className="w-56"
          />
        </div>
      </div>

      {/* Actions */}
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
            const board = BOARDS.find((b) => b.id === selected) ?? BOARDS[0];
            onContinue(board, port);
          }}
          className="btn-flame flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-bold"
        >
          <Flash size={15} />
          Continue to Workspace
        </button>
      </div>
    </Modal>
  );
}
