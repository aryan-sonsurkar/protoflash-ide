import { useState } from 'react';
import { FolderOpen, X } from 'lucide-react';
import { Dropdown, Modal } from './ui';

export type ThemePref = 'System' | 'Light' | 'Dark';

interface SettingsModalProps {
  themePref: ThemePref;
  onThemeChange: (pref: ThemePref) => void;
  onClose: () => void;
}

export function SettingsModal({ themePref, onThemeChange, onClose }: SettingsModalProps) {
  const [fontSize, setFontSize] = useState('13 px');
  const [cliPath, setCliPath] = useState('C:\\Program Files\\Arduino CLI\\arduino-cli.exe');
  const [autoDetect, setAutoDetect] = useState(true);

  return (
    <Modal onClose={onClose} width="max-w-lg">
      <div className="flex items-center justify-between border-b border-edge px-6 py-4">
        <h2 className="text-base font-bold text-slate-100">Settings</h2>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-card hover:text-slate-200"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex flex-col gap-5 px-6 py-5">
        {/* Theme */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-200">Theme</p>
            <p className="text-xs text-slate-500">Interface appearance</p>
          </div>
          <Dropdown
            value={themePref}
            options={['System', 'Light', 'Dark']}
            onChange={(val) => onThemeChange(val as ThemePref)}
            className="w-40"
          />
        </div>

        {/* Font Size */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-200">Font Size</p>
            <p className="text-xs text-slate-500">Editor text size</p>
          </div>
          <Dropdown
            value={fontSize}
            options={['12 px', '13 px', '14 px', '16 px']}
            onChange={setFontSize}
            className="w-40"
          />
        </div>

        {/* arduino-cli path */}
        <div>
          <p className="mb-1.5 text-sm font-semibold text-slate-200">arduino-cli path</p>
          <div className="flex gap-2">
            <input
              value={cliPath}
              onChange={(e) => setCliPath(e.target.value)}
              spellCheck={false}
              className="min-w-0 flex-1 rounded-lg border border-edge bg-card px-3 py-2 font-mono text-xs text-slate-300 transition focus:border-flame focus:outline-none"
            />
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg border border-edge bg-card px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-flame/60 hover:text-flame"
            >
              <FolderOpen size={14} />
              Browse
            </button>
          </div>
        </div>

        {/* Auto-detect COM port */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-200">Auto-detect COM port</p>
            <p className="text-xs text-slate-500">Pick the connected board automatically</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoDetect}
            onClick={() => setAutoDetect((v) => !v)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition ${
              autoDetect ? 'bg-gradient-to-r from-flame-start to-flame-end' : 'bg-edge'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                autoDetect ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="flex justify-end border-t border-edge px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="btn-flame rounded-lg px-5 py-2 text-sm font-bold"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}
