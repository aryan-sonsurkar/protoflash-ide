import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Plug,
  PlugZap,
  Send,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { ConsoleLine, DrawerTab, FlashStatus } from '../types/ide';

interface BottomDrawerProps {
  activeTab: DrawerTab;
  onSelectTab: (tab: DrawerTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  consoleLines: ConsoleLine[];
  onClearConsole: () => void;
  status: FlashStatus;
  dryRun: boolean;
  serialOutput: string;
  serialConnected: boolean;
  baudRate: number;
  onBaudRateChange: (baud: number) => void;
  selectedPort: string;
  onToggleSerialConnect: () => void;
  onClearSerial: () => void;
  onSendSerialLine: (line: string) => void;
}

const BAUD_RATES = [9600, 57600, 115200, 230400, 460800, 921600];

export const BottomDrawer: React.FC<BottomDrawerProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  consoleLines,
  onClearConsole,
  status,
  dryRun,
  serialOutput,
  serialConnected,
  baudRate,
  onBaudRateChange,
  selectedPort,
  onToggleSerialConnect,
  onClearSerial,
  onSendSerialLine,
}) => {
  const [autoScroll, setAutoScroll] = useState(true);
  const [serialInput, setSerialInput] = useState('');
  const consoleEndRef = useRef<HTMLDivElement | null>(null);
  const serialEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!collapsed && autoScroll && activeTab === 'console') {
      consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [consoleLines, collapsed, autoScroll, activeTab]);

  useEffect(() => {
    if (!collapsed && autoScroll && activeTab === 'serial') {
      serialEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [serialOutput, collapsed, autoScroll, activeTab]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serialInput.trim() || !serialConnected) return;
    onSendSerialLine(serialInput);
    setSerialInput('');
  };

  const statusLabel =
    status === 'Idle'
      ? `Ready · ${selectedPort || 'No USB port'}${dryRun ? ' (Mock)' : ''}`
      : status === 'Success'
      ? `Flashed · ${selectedPort || 'ESP32'}`
      : `${status}${selectedPort ? ` · ${selectedPort}` : ''}`;

  return (
    <section className={`bottom-drawer ${collapsed ? 'collapsed' : ''}`}>
      <div className="drawer-header">
        <div className="drawer-left">
          <span className={`status-indicator status-${status.toLowerCase()}`}>
            <span className="status-dot" />
            <span>{statusLabel}</span>
          </span>

          <div className="drawer-tabs">
            <button
              type="button"
              className={`drawer-tab ${!collapsed && activeTab === 'console' ? 'active' : ''}`}
              onClick={() => {
                if (!collapsed && activeTab === 'console') {
                  onToggleCollapse();
                } else {
                  onSelectTab('console');
                  if (collapsed) onToggleCollapse();
                }
              }}
            >
              <Terminal size={13} />
              <span>Console</span>
            </button>

            <button
              type="button"
              className={`drawer-tab ${!collapsed && activeTab === 'serial' ? 'active' : ''}`}
              onClick={() => {
                if (!collapsed && activeTab === 'serial') {
                  onToggleCollapse();
                } else {
                  onSelectTab('serial');
                  if (collapsed) onToggleCollapse();
                }
              }}
            >
              <Activity size={13} />
              <span>Serial</span>
              {serialConnected && <span className="serial-dot on" />}
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="drawer-controls">
            {activeTab === 'serial' && (
              <>
                <select
                  className="baud-select"
                  value={baudRate}
                  onChange={(e) => onBaudRateChange(Number(e.target.value))}
                  disabled={serialConnected}
                  title="Speed your board talks at — leave it at 115200 unless your teacher says otherwise"
                  aria-label="Serial Baud Rate"
                >
                  {BAUD_RATES.map((b) => (
                    <option key={b} value={b}>
                      {b} baud
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={`mini-btn ${serialConnected ? 'mini-btn-active' : ''}`}
                  onClick={onToggleSerialConnect}
                  disabled={!selectedPort && !serialConnected}
                >
                  {serialConnected ? <PlugZap size={13} /> : <Plug size={13} />}
                  <span>{serialConnected ? 'Disconnect' : 'Connect'}</span>
                </button>
              </>
            )}

            <label className="autoscroll-toggle">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
              />
              <span>Auto-scroll</span>
            </label>

            <button
              type="button"
              className="mini-btn"
              onClick={activeTab === 'console' ? onClearConsole : onClearSerial}
              title="Clear Output"
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>

            <button
              type="button"
              className="ghost-icon-btn"
              onClick={onToggleCollapse}
              title="Collapse Drawer"
              aria-label="Collapse Drawer"
            >
              <ChevronDown size={15} />
            </button>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="drawer-body">
          {activeTab === 'console' ? (
            <div className="console-output" role="log" aria-live="polite">
              {consoleLines.length === 0 ? (
                <div className="empty-log">
                  Ready. Click <strong>Flash</strong> to compile and upload to your ESP32.
                </div>
              ) : (
                consoleLines.map((line) => (
                  <div key={line.id} className={`log-line log-${line.stream}`}>
                    <span className="log-time">{line.timestamp}</span>
                    <span className="log-text">{line.text}</span>
                  </div>
                ))
              )}
              <div ref={consoleEndRef} />
            </div>
          ) : (
            <div className="serial-pane">
              <div className="serial-output" role="log" aria-live="polite">
                {serialOutput ? (
                  <pre className="serial-pre">{serialOutput}</pre>
                ) : (
                  <div className="empty-log">
                    {serialConnected
                      ? `Listening to ${selectedPort}… words from your board will appear here.`
                      : 'No board is talking yet. Steps: 1. Pick your board at the top. 2. Plug it in with the USB cable. 3. Click Connect above.'}
                  </div>
                )}
                <div ref={serialEndRef} />
              </div>
              <form className="serial-input-row" onSubmit={handleSend}>
                <input
                  type="text"
                  className="serial-input"
                  value={serialInput}
                  onChange={(e) => setSerialInput(e.target.value)}
                  placeholder={
                    serialConnected
                      ? 'Type a message to your board, then press Send...'
                      : 'Connect first, then you can type here'
                  }
                  disabled={!serialConnected}
                />
                <button
                  type="submit"
                  className="flash-cta btn-sm"
                  disabled={!serialConnected || !serialInput.trim()}
                >
                  <Send size={13} />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
