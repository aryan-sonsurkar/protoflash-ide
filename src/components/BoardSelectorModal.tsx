import React from 'react';
import { X } from 'lucide-react';
import type { TargetBoard } from '../types/ide';

interface BoardSelectorModalProps {
  open: boolean;
  onClose: () => void;
  onSelectBoard: (boardId: TargetBoard) => void;
  onPlayClickSound?: () => void;
}

const ArduinoUnoArt: React.FC = () => (
  <svg width="86" height="68" viewBox="0 0 86 68" fill="none" aria-hidden="true">
    <rect x="8" y="10" width="70" height="48" rx="6" fill="#0f766e" stroke="#2dd4bf" strokeWidth="2" />
    <rect x="4" y="18" width="12" height="14" rx="2" fill="#94a3b8" />
    <rect x="6" y="42" width="10" height="10" rx="2" fill="#1e293b" />
    <rect x="30" y="28" width="32" height="12" rx="2" fill="#1e293b" />
    <rect x="22" y="13" width="46" height="5" rx="1" fill="#0f172a" />
    <rect x="22" y="50" width="46" height="5" rx="1" fill="#0f172a" />
    <circle cx="66" cy="22" r="3" fill="#fbbf24" />
  </svg>
);

const ArduinoNanoArt: React.FC = () => (
  <svg width="86" height="68" viewBox="0 0 86 68" fill="none" aria-hidden="true">
    <rect x="16" y="18" width="54" height="32" rx="4" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="2" />
    <rect x="10" y="27" width="10" height="14" rx="2" fill="#cbd5e1" />
    <rect x="35" y="27" width="16" height="14" rx="2" fill="#0f172a" transform="rotate(45 43 34)" />
    <circle cx="60" cy="34" r="3.5" fill="#e2e8f0" />
    <rect x="20" y="20" width="46" height="3" rx="1" fill="#fbbf24" />
    <rect x="20" y="45" width="46" height="3" rx="1" fill="#fbbf24" />
  </svg>
);

const Esp32Art: React.FC = () => (
  <svg width="86" height="68" viewBox="0 0 86 68" fill="none" aria-hidden="true">
    <rect x="12" y="12" width="62" height="44" rx="5" fill="#18181b" stroke="#ff7700" strokeWidth="2" />
    <rect x="46" y="18" width="22" height="32" rx="3" fill="#94a3b8" />
    <rect x="16" y="20" width="20" height="28" rx="2" fill="#27272a" />
    <path d="M22 28h8M22 34h8M22 40h8" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
    <rect x="8" y="27" width="8" height="14" rx="1.5" fill="#cbd5e1" />
    <circle cx="39" cy="22" r="2.5" fill="#ef4444" />
    <circle cx="39" cy="46" r="2.5" fill="#38bdf8" />
  </svg>
);

const MicrobitArt: React.FC = () => (
  <svg width="86" height="68" viewBox="0 0 86 68" fill="none" aria-hidden="true">
    <rect x="10" y="12" width="66" height="44" rx="7" fill="#1e1b4b" stroke="#a78bfa" strokeWidth="2" />
    <circle cx="22" cy="34" r="5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
    <circle cx="64" cy="34" r="5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
    <g fill="#ef4444">
      <rect x="33" y="22" width="3" height="3" rx="0.5" />
      <rect x="38" y="22" width="3" height="3" rx="0.5" />
      <rect x="45" y="22" width="3" height="3" rx="0.5" />
      <rect x="50" y="22" width="3" height="3" rx="0.5" />
      <rect x="33" y="27" width="3" height="3" rx="0.5" />
      <rect x="41.5" y="27" width="3" height="3" rx="0.5" />
      <rect x="50" y="27" width="3" height="3" rx="0.5" />
      <rect x="36" y="33" width="3" height="3" rx="0.5" />
      <rect x="47" y="33" width="3" height="3" rx="0.5" />
      <rect x="41.5" y="38" width="3" height="3" rx="0.5" />
    </g>
    <rect x="16" y="51" width="54" height="5" rx="1" fill="#fbbf24" />
  </svg>
);

const BOARD_OPTIONS: Array<{
  id: TargetBoard;
  label: string;
  art: React.ReactNode;
}> = [
  { id: 'uno', label: 'Arduino', art: <ArduinoUnoArt /> },
  { id: 'nano', label: 'Arduino Nano', art: <ArduinoNanoArt /> },
  { id: 'esp32', label: 'Esp32', art: <Esp32Art /> },
  { id: 'microbit', label: 'Microbit', art: <MicrobitArt /> },
];

export const BoardSelectorModal: React.FC<BoardSelectorModalProps> = ({
  open,
  onClose,
  onSelectBoard,
  onPlayClickSound,
}) => {
  if (!open) return null;

  return (
    <div className="board-selector-backdrop" onClick={onClose}>
      <div
        className="board-selector-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-selector-title"
      >
        <button
          type="button"
          className="board-selector-close"
          onClick={() => {
            onPlayClickSound?.();
            onClose();
          }}
          aria-label="Close board selector"
        >
          <X size={16} />
        </button>

        <div className="board-selector-grid">
          {BOARD_OPTIONS.map((board) => (
            <button
              key={board.id}
              type="button"
              className="board-option-card"
              onClick={() => {
                onPlayClickSound?.();
                onSelectBoard(board.id);
              }}
            >
              <div className="board-option-art">{board.art}</div>
              <div className="board-option-label">{board.label}</div>
            </button>
          ))}
        </div>

        <h2 id="board-selector-title" className="board-selector-title">
          Select your board
        </h2>
      </div>
    </div>
  );
};
