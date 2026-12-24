import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  Code2,
  Cpu,
  FilePlus2,
  FolderOpen,
  Loader2,
  Moon,
  RefreshCw,
  Save,
  Settings,
  Sparkles,
  Sun,
  Usb,
  Zap,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import type {
  CodeLanguage,
  FlashStatus,
  FlashTransport,
  SerialPortInfo,
  StarterTemplate,
  TargetBoard,
  TargetBoardConfig,
  ThemeMode,
} from '../types/ide';

interface TopToolbarProps {
  boards: TargetBoardConfig[];
  selectedBoardId: TargetBoard;
  onSelectBoard: (boardId: TargetBoard) => void;
  language: CodeLanguage;
  onSelectLanguage: (lang: CodeLanguage) => void;
  ports: SerialPortInfo[];
  selectedPort: string;
  onSelectPort: (port: string) => void;
  onRefreshPorts: () => void;
  flashTransport: FlashTransport;
  onSelectFlashTransport: (transport: FlashTransport) => void;
  otaDeviceId: string;
  status: FlashStatus;
  onCompile: () => void;
  onUpload: () => void;
  onNewProject: () => void;
  onOpenProject: () => void;
  onSaveProject: () => void;
  templates: StarterTemplate[];
  onLoadTemplate: (template: StarterTemplate) => void;
  aiOpen: boolean;
  onToggleAi: () => void;
  codeOpen: boolean;
  onToggleCode: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  boards,
  selectedBoardId,
  onSelectBoard,
  language,
  onSelectLanguage,
  ports,
  selectedPort,
  onSelectPort,
  onRefreshPorts,
  flashTransport,
  onSelectFlashTransport,
  otaDeviceId,
  status,
  onCompile,
  onUpload,
  onNewProject,
  onOpenProject,
  onSaveProject,
  templates,
  onLoadTemplate,
  aiOpen,
  onToggleAi,
  codeOpen,
  onToggleCode,
  theme,
  onToggleTheme,
  onOpenSettings,
}) => {
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [exampleQuery, setExampleQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const isBusy = status === 'Compiling' || status === 'Uploading';

  const activeBoard = boards.find((b) => b.id === selectedBoardId) || boards[0];
  const supportsCpp = activeBoard?.supportedLanguages.includes('cpp') ?? true;
  const supportsPython = activeBoard?.supportedLanguages.includes('python') ?? false;

  const filteredTemplates = templates.filter((tpl) => {
    const q = exampleQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      tpl.title.toLowerCase().includes(q) ||
      tpl.subtitle.toLowerCase().includes(q) ||
      tpl.badge.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setExamplesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="top-toolbar">
      {/* Left: Brand + compact File icons + Examples */}
      <div className="toolbar-group">
        <BrandMark />

        <div className="pill-group" title="Project Files">
          <button
            type="button"
            className="ghost-icon-btn"
            onClick={onNewProject}
            title="New Project"
            aria-label="New Project"
          >
            <FilePlus2 size={15} />
          </button>
          <button
            type="button"
            className="ghost-icon-btn"
            onClick={onOpenProject}
            title="Open Project"
            aria-label="Open Project"
          >
            <FolderOpen size={15} />
          </button>
          <button
            type="button"
            className="ghost-icon-btn"
            onClick={onSaveProject}
            title="Save Project"
            aria-label="Save Project"
          >
            <Save size={15} />
          </button>
        </div>

        <div className="dropdown-container" ref={dropdownRef}>
          <button
            type="button"
            className="pill-btn"
            onClick={() => setExamplesOpen((prev) => !prev)}
            title="Starter Examples"
          >
            <Sparkles size={13} className="accent-icon" />
            <span>Examples</span>
            <ChevronDown size={13} />
          </button>
          {examplesOpen && (
            <div className="dropdown-menu">
              <div className="dropdown-header">
                Starter Projects ({templates.length})
              </div>
              <input
                type="text"
                className="dropdown-search"
                placeholder="Search ESP32, Nano, micro:bit, sensor..."
                value={exampleQuery}
                onChange={(e) => setExampleQuery(e.target.value)}
                autoFocus
              />
              <div className="dropdown-list">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      onLoadTemplate(tpl);
                      setExamplesOpen(false);
                      setExampleQuery('');
                    }}
                  >
                    <div className="dropdown-item-top">
                      <span className="dropdown-item-title">{tpl.title}</span>
                      <span className="dropdown-item-badge">{tpl.badge}</span>
                    </div>
                    <div className="dropdown-item-sub">{tpl.subtitle}</div>
                  </button>
                ))}
                {filteredTemplates.length === 0 && (
                  <div className="dropdown-empty">No matching projects</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Target Board, Language Toggle, Port */}
      <div className="toolbar-group toolbar-center">
        <span className="step-badge" title="Step 1 of 3: choose the board you are using">
          1 · Pick board
        </span>
        <div className="pill-select" title="Step 1: Pick the board plugged into your computer">
          <Cpu size={14} className="accent-icon" />
          <select
            value={selectedBoardId}
            onChange={(e) => onSelectBoard(e.target.value as TargetBoard)}
            aria-label="Target Board"
          >
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lang-segmented" role="group" aria-label="Target Language">
          <button
            type="button"
            className={`lang-seg-btn ${language === 'cpp' ? 'active' : ''}`}
            disabled={!supportsCpp}
            onClick={() => onSelectLanguage('cpp')}
            title="Generate C/C++ Sketch"
          >
            C++
          </button>
          <button
            type="button"
            className={`lang-seg-btn ${language === 'python' ? 'active' : ''}`}
            disabled={!supportsPython}
            onClick={() => onSelectLanguage('python')}
            title={
              supportsPython
                ? 'Generate Python / MicroPython'
                : `Python is not supported on ${activeBoard?.name || 'this board'}`
            }
          >
            Python
          </button>
        </div>

        <span className="step-badge" title="Step 2 of 3: plug in your board, or send by Wi-Fi">
          2 · Connect
        </span>
        <div className="pill-select" title="Step 2: Plug in with USB cable, or (ESP32 boards only) send over Wi-Fi">
          {flashTransport === 'ota' ? (
            <CloudUpload size={14} className="accent-icon" />
          ) : (
            <Usb size={14} className="accent-icon" />
          )}
          <select
            value={flashTransport === 'ota' ? '__REMOTE_OTA__' : selectedPort}
            onChange={(e) => {
              if (e.target.value === '__REMOTE_OTA__') {
                onSelectFlashTransport('ota');
              } else {
                onSelectFlashTransport('usb');
                onSelectPort(e.target.value);
              }
            }}
            aria-label="Flash Transport or Serial Port"
          >
            {ports.length === 0 ? (
              <option value="">No board plugged in yet</option>
            ) : (
              ports.map((p) => (
                <option key={p.portName} value={p.portName}>
                  USB cable: {p.portName}
                </option>
              ))
            )}
            {activeBoard?.otaCapable && (
              <option value="__REMOTE_OTA__">
                Wi-Fi — no cable ({otaDeviceId || 'Anywhere'})
              </option>
            )}
          </select>
          <button
            type="button"
            className="refresh-inline-btn"
            onClick={onRefreshPorts}
            title="Refresh Ports"
            aria-label="Refresh Ports"
          >
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {/* Right: Flash CTA + Verify + Code toggle + Theme & Settings */}
      <div className="toolbar-group">
        <span className="step-badge" title="Step 3 of 3: check your code, then send it to the board">
          3 · Send to board
        </span>
        <button
          type="button"
          className="ghost-icon-btn"
          onClick={onCompile}
          disabled={isBusy || language === 'python'}
          title={
            language === 'python'
              ? 'Checking works in Blocks/C++ mode. In Python mode, just press Send.'
              : 'Check my code first (sends nothing yet)'
          }
          aria-label="Verify Sketch"
        >
          <CheckCircle2 size={16} />
        </button>

        <button
          type="button"
          className="flash-cta"
          onClick={onUpload}
          disabled={isBusy || language === 'python' || selectedBoardId === 'microbit'}
          title={
            selectedBoardId === 'microbit'
              ? 'micro:bit saves like a pen drive — copy your code onto it (see your teacher)'
              : language === 'python'
              ? 'Switch to Blocks/C++ mode first, then press Send'
              : flashTransport === 'ota'
              ? 'Send your program to the board over Wi-Fi (no cable needed)'
              : 'Send your program to the board with the USB cable'
          }
        >
          {isBusy ? <Loader2 size={15} className="spin" /> : <Zap size={15} />}
          <span>
            {isBusy ? `${status}...` : flashTransport === 'ota' ? 'Send by Wi-Fi' : 'Send to board'}
          </span>
        </button>

        <button
          type="button"
          className={`pill-btn ${aiOpen ? 'pill-btn-active' : ''}`}
          onClick={onToggleAi}
          title="Ask Milo, your robot tutor"
        >
          <Bot size={14} />
          <span>AI</span>
        </button>

        <button
          type="button"
          className={`pill-btn ${codeOpen ? 'pill-btn-active' : ''}`}
          onClick={onToggleCode}
          title="Toggle Live Code Preview"
        >
          <Code2 size={14} />
          <span>Code</span>
        </button>

        <button
          type="button"
          className="ghost-icon-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          className="ghost-icon-btn"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
};
