import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  ChevronDown,
  Code2,
  Cpu,
  FilePlus2,
  Flag,
  FolderOpen,
  Loader2,
  Octagon,
  Redo2,
  RefreshCw,
  Save,
  Settings,
  Sparkles,
  Terminal,
  Undo2,
  Upload,
  Usb,
  Wand2,
  Wifi,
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
  projectName: string;
  onProjectNameChange: (name: string) => void;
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
  simOpen?: boolean;
  onToggleSim?: () => void;
  onOpenMagicBlocks?: () => void;
  codeOpen: boolean;
  onToggleCode: () => void;
  onSetCodeOpen?: (open: boolean) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onClearWorkspace?: () => void;
  drawerCollapsed?: boolean;
  onToggleDrawer?: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onGoHome?: () => void;
  onOpenBoardSelector?: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  boards,
  selectedBoardId,
  projectName,
  onProjectNameChange,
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
  simOpen,
  onToggleSim,
  onOpenMagicBlocks,
  codeOpen,
  onToggleCode,
  onSetCodeOpen,
  onUndo,
  onRedo,
  onClearWorkspace,
  drawerCollapsed,
  onToggleDrawer,
  onOpenSettings,
  onGoHome,
  onOpenBoardSelector,
}) => {
  const [fileOpen, setFileOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const [portsOpen, setPortsOpen] = useState(false);
  const [exampleQuery, setExampleQuery] = useState('');

  const fileRef = useRef<HTMLDivElement | null>(null);
  const editRef = useRef<HTMLDivElement | null>(null);
  const examplesRef = useRef<HTMLDivElement | null>(null);
  const portsRef = useRef<HTMLDivElement | null>(null);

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
      if (fileRef.current && !fileRef.current.contains(e.target as Node)) setFileOpen(false);
      if (editRef.current && !editRef.current.contains(e.target as Node)) setEditOpen(false);
      if (examplesRef.current && !examplesRef.current.contains(e.target as Node)) setExamplesOpen(false);
      if (portsRef.current && !portsRef.current.contains(e.target as Node)) setPortsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeWorkspaceTab = !codeOpen ? 'blocks' : language === 'python' ? 'python' : 'cpp';

  return (
    <div className="pb-header-stack">
      {/* Top PictoBlox Purple Bar */}
      <header className="pb-topbar">
        <div className="pb-topbar-left">
          <button
            type="button"
            className="pf-logo-home-btn"
            onClick={onGoHome}
            title="Back to Welcome Dashboard"
            aria-label="Back to Welcome Dashboard"
          >
            <BrandMark />
          </button>

          {/* File Dropdown */}
          <div className="dropdown-container" ref={fileRef}>
            <button
              type="button"
              className={`pb-menu-btn ${fileOpen ? 'active' : ''}`}
              onClick={() => setFileOpen((p) => !p)}
            >
              <span>File</span>
              <ChevronDown size={13} />
            </button>
            {fileOpen && (
              <div className="dropdown-menu pb-simple-menu">
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onNewProject();
                    setFileOpen(false);
                  }}
                >
                  <div className="pb-menu-item-row">
                    <FilePlus2 size={14} /> <span>New Project</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onOpenProject();
                    setFileOpen(false);
                  }}
                >
                  <div className="pb-menu-item-row">
                    <FolderOpen size={14} /> <span>Open from Computer</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onSaveProject();
                    setFileOpen(false);
                  }}
                >
                  <div className="pb-menu-item-row">
                    <Save size={14} /> <span>Save to Computer</span>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Edit Dropdown */}
          <div className="dropdown-container" ref={editRef}>
            <button
              type="button"
              className={`pb-menu-btn ${editOpen ? 'active' : ''}`}
              onClick={() => setEditOpen((p) => !p)}
            >
              <span>Edit</span>
              <ChevronDown size={13} />
            </button>
            {editOpen && (
              <div className="dropdown-menu pb-simple-menu">
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onUndo?.();
                    setEditOpen(false);
                  }}
                >
                  Undo
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onRedo?.();
                    setEditOpen(false);
                  }}
                >
                  Redo
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    onClearWorkspace?.();
                    setEditOpen(false);
                  }}
                >
                  Clear Workspace
                </button>
              </div>
            )}
          </div>

          {/* Examples Dropdown */}
          <div className="dropdown-container" ref={examplesRef}>
            <button
              type="button"
              className={`pb-menu-btn ${examplesOpen ? 'active' : ''}`}
              onClick={() => setExamplesOpen((p) => !p)}
            >
              <Sparkles size={13} />
              <span>Examples</span>
            </button>
            {examplesOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  Starter Projects ({templates.length})
                </div>
                <input
                  type="text"
                  className="dropdown-search"
                  placeholder="Search Arduino, ESP32, Nano, micro:bit..."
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

          {/* Board Selector Button */}
          <button
            type="button"
            className="pb-menu-btn pb-board-menu-btn"
            onClick={onOpenBoardSelector}
            title="Switch Board"
          >
            <Cpu size={14} />
            <span>Board: {activeBoard?.shortName || 'Select'}</span>
          </button>

          {/* Connect / Port Dropdown */}
          <div className="dropdown-container" ref={portsRef}>
            <button
              type="button"
              className={`pb-menu-btn ${selectedPort ? 'connected' : ''}`}
              onClick={() => setPortsOpen((p) => !p)}
            >
              {flashTransport === 'ota' ? <Wifi size={14} /> : <Usb size={14} />}
              <span>
                {flashTransport === 'ota'
                  ? 'Wi-Fi OTA'
                  : selectedPort || 'Connect'}
              </span>
            </button>
            {portsOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-header pf-port-header">
                  <span>USB Ports</span>
                  <button
                    type="button"
                    className="refresh-inline-btn"
                    onClick={onRefreshPorts}
                    title="Refresh Ports"
                  >
                    <RefreshCw size={12} />
                  </button>
                </div>
                <div className="dropdown-list">
                  {ports.length === 0 ? (
                    <div className="dropdown-empty">No board plugged in yet</div>
                  ) : (
                    ports.map((p) => (
                      <button
                        key={p.portName}
                        type="button"
                        className={`dropdown-item ${selectedPort === p.portName && flashTransport === 'usb' ? 'active' : ''}`}
                        onClick={() => {
                          onSelectFlashTransport('usb');
                          onSelectPort(p.portName);
                          setPortsOpen(false);
                        }}
                      >
                        <div className="dropdown-item-top">
                          <span className="dropdown-item-title">{p.portName}</span>
                          <span className="dropdown-item-badge">USB</span>
                        </div>
                        <div className="dropdown-item-sub">
                          {p.manufacturer || p.product || 'Serial Device'}
                        </div>
                      </button>
                    ))
                  )}
                  {activeBoard?.otaCapable && (
                    <button
                      type="button"
                      className={`dropdown-item ${flashTransport === 'ota' ? 'active' : ''}`}
                      onClick={() => {
                        onSelectFlashTransport('ota');
                        setPortsOpen(false);
                      }}
                    >
                      <div className="dropdown-item-top">
                        <span className="dropdown-item-title">Wi-Fi OTA</span>
                        <span className="dropdown-item-badge">Wireless</span>
                      </div>
                      <div className="dropdown-item-sub">
                        {otaDeviceId || 'Send over Wi-Fi'}
                      </div>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Project Name Box */}
          <div className="pb-project-box">
            <input
              type="text"
              className="pb-project-input"
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              aria-label="Project Name"
            />
            <button
              type="button"
              className="pb-project-save-btn"
              onClick={onSaveProject}
              title="Save Project"
              aria-label="Save Project"
            >
              <Save size={14} />
            </button>
          </div>
        </div>

        {/* Right: Magic Blocks / Simulate / Upload / Milo AI / Settings */}
        <div className="pb-topbar-right">
          {onOpenMagicBlocks && (
            <button
              type="button"
              className="pb-magic-btn"
              onClick={onOpenMagicBlocks}
              title="Describe in plain English to build blocks"
            >
              <Wand2 size={14} />
              <span>Magic Blocks</span>
            </button>
          )}

          {onToggleSim && (
            <button
              type="button"
              className={`pb-sim-btn ${simOpen ? 'active' : ''}`}
              onClick={onToggleSim}
              title="Test your blocks on a Virtual Board (no hardware needed)"
            >
              <Cpu size={14} />
              <span>Simulate</span>
            </button>
          )}

          <button
            type="button"
            className="pb-upload-btn"
            onClick={onUpload}
            disabled={isBusy || language === 'python' || selectedBoardId === 'microbit'}
            title="Upload / Flash to Board"
          >
            {isBusy ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
            <span>{isBusy ? `${status}...` : 'Upload'}</span>
          </button>

          <button
            type="button"
            className={`pb-icon-btn ${aiOpen ? 'active' : ''}`}
            onClick={onToggleAi}
            title="Ask Milo AI"
            aria-label="Ask Milo AI"
          >
            <Bot size={17} />
          </button>

          <button
            type="button"
            className="pb-icon-btn"
            onClick={onOpenSettings}
            title="Settings"
            aria-label="Settings"
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      {/* Sub-header Bar: Blocks | Python | C++ Tabs + Run Controls */}
      <div className="pb-subbar">
        <div className="pb-tabs-row">
          <button
            type="button"
            className={`pb-tab ${activeWorkspaceTab === 'blocks' ? 'active' : ''}`}
            onClick={() => {
              if (onSetCodeOpen) onSetCodeOpen(false);
              else if (codeOpen) onToggleCode();
            }}
          >
            <Sparkles size={14} />
            <span>Blocks</span>
          </button>
          <button
            type="button"
            className={`pb-tab ${activeWorkspaceTab === 'python' ? 'active' : ''}`}
            disabled={!supportsPython}
            onClick={() => {
              onSelectLanguage('python');
              if (onSetCodeOpen) onSetCodeOpen(true);
              else if (!codeOpen) onToggleCode();
            }}
            title={supportsPython ? 'Python Code' : `Python not supported on ${activeBoard?.name}`}
          >
            <Code2 size={14} />
            <span>Python</span>
          </button>
          <button
            type="button"
            className={`pb-tab ${activeWorkspaceTab === 'cpp' ? 'active' : ''}`}
            disabled={!supportsCpp}
            onClick={() => {
              onSelectLanguage('cpp');
              if (onSetCodeOpen) onSetCodeOpen(true);
              else if (!codeOpen) onToggleCode();
            }}
          >
            <Code2 size={14} />
            <span>C++</span>
          </button>
        </div>

        <div className="pb-subbar-right">
          <button
            type="button"
            className="pb-sub-icon-btn"
            onClick={onUndo}
            title="Undo"
            aria-label="Undo"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="pb-sub-icon-btn"
            onClick={onRedo}
            title="Redo"
            aria-label="Redo"
          >
            <Redo2 size={15} />
          </button>

          <div className="pb-flag-group">
            <button
              type="button"
              className="pb-flag-btn"
              onClick={onUpload}
              disabled={isBusy}
              title="Run / Send to Board"
              aria-label="Run / Send to Board"
            >
              <Flag size={15} fill="currentColor" />
            </button>
            <button
              type="button"
              className="pb-stop-btn"
              onClick={onCompile}
              disabled={isBusy || language === 'python'}
              title="Verify / Check Code"
              aria-label="Verify / Check Code"
            >
              <Octagon size={15} fill="currentColor" />
            </button>
          </div>

          <button
            type="button"
            className={`pb-terminal-pill ${!drawerCollapsed ? 'active' : ''}`}
            onClick={onToggleDrawer}
            title="Toggle Console & Serial Monitor"
          >
            <Terminal size={14} />
            <span>Console</span>
          </button>
        </div>
      </div>
    </div>
  );
};
