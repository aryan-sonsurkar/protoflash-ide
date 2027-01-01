import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Check, ChevronDown } from 'lucide-react';

// ---------------------------------------------------------------------------
// Dropdown (custom, dark-themed — native <select> can't be styled enough)
// ---------------------------------------------------------------------------

interface DropdownProps {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  className?: string;
}

export function Dropdown({ value, options, onChange, className = '' }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-edge bg-card px-3 py-1.5 text-sm text-slate-200 transition hover:border-slate-500 focus:border-flame focus:outline-none"
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="animate-fade-up absolute left-0 top-[calc(100%+4px)] z-50 min-w-full overflow-hidden rounded-lg border border-edge bg-card py-1 shadow-2xl shadow-black/50">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-sm transition hover:bg-[#232838] ${
                opt === value ? 'text-flame' : 'text-slate-300'
              }`}
            >
              <span className="truncate">{opt}</span>
              {opt === value && <Check size={13} className="shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modal shell
// ---------------------------------------------------------------------------

interface ModalProps {
  onClose: () => void;
  children: ReactNode;
  width?: string;
}

export function Modal({ onClose, children, width = 'max-w-xl' }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-[2px]"
      onMouseDown={onClose}
    >
      <div
        className={`animate-fade-up w-full ${width} rounded-2xl border border-edge bg-panel shadow-2xl shadow-black/60`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Transient toast (Save / Open feedback)
// ---------------------------------------------------------------------------

interface ToastCtx {
  msg: string | null;
  show: (m: string) => void;
}

const ToastContext = createContext<ToastCtx>({ msg: null, show: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 1900);
  }, []);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ msg, show }}>
      {children}
      {msg && (
        <div className="animate-fade-up pointer-events-none fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full border border-edge bg-card px-4 py-2 text-xs font-medium text-slate-200 shadow-xl shadow-black/50">
          {msg}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastCtx {
  return useContext(ToastContext);
}
