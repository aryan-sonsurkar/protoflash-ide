import React from 'react';
import { Trash2 } from 'lucide-react';
import type { BlockDef } from './data';

interface NotchedBlockProps {
  block: BlockDef;
  onClick?: () => void;
  onRemove?: () => void;
  compact?: boolean;
}

/**
 * Renders a Scratch / PictoBlox-style notched puzzle block (hat, C-wrap, or statement)
 * with inline rounded input pills.
 */
export const NotchedBlock: React.FC<NotchedBlockProps> = ({
  block,
  onClick,
  onRemove,
  compact = false,
}) => {
  const isHat = block.id === 'when-started' || block.id === 'on-button';
  const isControl = block.id === 'if-greater' || block.id === 'repeat';

  // Split label tokens like [A0] or [500] into inline pill inputs
  const parts = block.label.split(/(\bA0\b|\b500\b|\b200 ms\b|\b90°\b|\b10\b|\bHIGH\b)/g);

  return (
    <div
      onClick={onClick}
      className={`group relative select-none transition-transform duration-100 ${
        onClick ? 'cursor-pointer hover:translate-x-0.5' : ''
      } ${block.indent ? 'ml-6' : ''}`}
      style={{ filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))' }}
    >
      {/* Top Hat curve for Events */}
      {isHat && (
        <div
          className="h-2.5 w-32 rounded-t-[14px] border-t border-l border-r border-white/25"
          style={{ backgroundColor: block.color }}
        />
      )}

      {/* Main Block Body */}
      <div
        className={`relative flex items-center gap-2 border border-white/20 px-3.5 font-semibold text-white ${
          isHat ? 'rounded-b-lg rounded-tr-lg py-2' : 'rounded-lg py-2'
        } ${compact ? 'text-[11px]' : 'text-[12px]'}`}
        style={{
          backgroundColor: block.color,
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -2px 0 rgba(0,0,0,0.22)',
        }}
      >
        {/* Top notch cutout (unless hat) */}
        {!isHat && (
          <span
            className="absolute -top-[1px] left-4 h-1.5 w-5 rounded-b-sm bg-[#0F1117]/80"
            aria-hidden="true"
          />
        )}

        <span className="flex flex-wrap items-center gap-1.5">
          {parts.map((part, idx) => {
            if (/^(A0|500|200 ms|90°|10|HIGH)$/.test(part)) {
              return (
                <span
                  key={idx}
                  className="inline-flex items-center rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-900 shadow-inner"
                >
                  {part}
                </span>
              );
            }
            return <span key={idx}>{part}</span>;
          })}
        </span>

        {isControl && (
          <span className="ml-auto rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
            then
          </span>
        )}

        {onRemove && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            title="Remove block"
            className="ml-2 rounded p-0.5 text-white/70 opacity-0 transition hover:bg-black/25 hover:text-white group-hover:opacity-100"
          >
            <Trash2 size={12} />
          </button>
        )}

        {/* Bottom connector tab */}
        <span
          className="absolute -bottom-1.5 left-4 z-10 h-1.5 w-5 rounded-b-sm border-b border-l border-r border-white/20"
          style={{ backgroundColor: block.color }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
