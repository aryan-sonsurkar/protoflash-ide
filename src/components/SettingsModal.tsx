import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  CloudDownload,
  Download,
  Loader2,
  RefreshCw,
  TestTube2,
  X,
} from 'lucide-react';
import type { AppUpdateInfo, CliStatus, XiaozhiConfig, XiaozhiTestResult } from '../types/ide';
import { testXiaozhiConnection } from '../services/xiaozhiBridge';
import {
  checkForAppUpdate,
  downloadAndInstallAppUpdate,
  resolveUpdaterEndpoint,
  saveUpdaterEndpoint,
} from '../services/updaterBridge';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  customCliPath: string;
  onCustomCliPathChange: (path: string) => void;
  cliStatus: CliStatus | null;
  onRecheckCli: () => void;
  dryRun: boolean;
  onToggleDryRun: () => void;
  xiaozhiConfig: XiaozhiConfig;
  onXiaozhiConfigChange: (config: XiaozhiConfig) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  customCliPath,
  onCustomCliPathChange,
  cliStatus,
  onRecheckCli,
  dryRun,
  onToggleDryRun,
  xiaozhiConfig,
  onXiaozhiConfigChange,
}) => {
  const [xiaozhiBusy, setXiaozhiBusy] = useState(false);
  const [xiaozhiResult, setXiaozhiResult] = useState<XiaozhiTestResult | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [updaterEndpoint, setUpdaterEndpoint] = useState<string>(() => resolveUpdaterEndpoint());
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateBusy, setUpdateBusy] = useState<'' | 'checking' | 'installing'>('');

  if (!open) return null;

  const handleTestXiaozhi = async () => {
    setXiaozhiBusy(true);
    setXiaozhiResult(null);
    try {
      const res = await testXiaozhiConnection(xiaozhiConfig, dryRun);
      setXiaozhiResult(res);
    } catch (err) {
      setXiaozhiResult({
        status: 'error',
        message: `Xiaozhi test failed: ${String(err)}`,
        httpStatus: null,
        latencyMs: null,
      });
    } finally {
      setXiaozhiBusy(false);
    }
  };

  const handleCheckUpdates = async () => {
    saveUpdaterEndpoint(updaterEndpoint);
    setUpdateBusy('checking');
    try {
      setUpdateInfo(await checkForAppUpdate());
    } finally {
      setUpdateBusy('');
    }
  };

  const handleDownloadUpdate = async () => {
    setUpdateBusy('installing');
    try {
      const res = await downloadAndInstallAppUpdate((percent) =>
        setUpdateInfo((prev) =>
          prev ? { ...prev, state: 'downloading', progressPercent: percent } : prev
        )
      );
      setUpdateInfo(res);
    } finally {
      setUpdateBusy('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="settings-status-box">
            {cliStatus?.available ? (
              <div className="cli-ok">
                <CheckCircle2 size={18} />
                <div>
                  <div className="cli-title">Ready to send programs to your board!</div>
                  <div className="cli-meta">{cliStatus.version}</div>
                  <div className="cli-path">{cliStatus.resolvedPath}</div>
                </div>
              </div>
            ) : (
              <div className="cli-warn">
                <AlertTriangle size={18} />
                <div>
                  <div className="cli-title">We can't find the tool that talks to your board</div>
                  <div className="cli-meta">
                    {cliStatus?.error ||
                      'Ask your teacher to set it up, or turn on Practice mode below.'}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="settings-toggle-row">
            <div className="settings-toggle-info">
              <div className="settings-toggle-title">
                <TestTube2 size={15} />
                <span>Practice mode (no board needed)</span>
              </div>
              <div className="settings-toggle-sub">
                Pretend-play: see how sending works without a real board plugged in.
              </div>
            </div>
            <button
              type="button"
              className={`toggle-pill ${dryRun ? 'active' : ''}`}
              onClick={onToggleDryRun}
            >
              {dryRun ? 'ON' : 'OFF'}
            </button>
          </div>

          {showAdvanced && (
            <>
          <label className="field-label" htmlFor="cli-path-input">
            Custom <code>arduino-cli</code> Binary Path (optional)
          </label>
          <div className="field-row">
            <input
              id="cli-path-input"
              type="text"
              className="text-input"
              value={customCliPath}
              onChange={(e) => onCustomCliPathChange(e.target.value)}
              placeholder="e.g. C:\tools\arduino-cli\arduino-cli.exe"
            />
            <button type="button" className="btn-secondary" onClick={onRecheckCli}>
              <RefreshCw size={14} />
              <span>Check again</span>
            </button>
          </div>
            </>
          )}

          {/* Xiaozhi AI Cloud */}
          <div className="settings-section-title">Robot helper brain (Xiaozhi) — only if your teacher set it up</div>
          <p className="simple-hint">
            This lets your board talk with a friendly AI voice helper. Most students can skip this.
          </p>
          {showAdvanced && (
            <>
          <label className="field-label" htmlFor="xiaozhi-endpoint-input">
            Helper address on the internet (starts with https://)
          </label>
          <input
            id="xiaozhi-endpoint-input"
            type="url"
            className="text-input"
            value={xiaozhiConfig.endpoint}
            onChange={(e) =>
              onXiaozhiConfigChange({ ...xiaozhiConfig, endpoint: e.target.value })
            }
            placeholder="https://api.xiaozhi.me"
            aria-label="Xiaozhi Endpoint"
          />
          <label className="field-label" htmlFor="xiaozhi-agent-input">
            Agent ID (optional)
          </label>
          <input
            id="xiaozhi-agent-input"
            type="text"
            className="text-input"
            value={xiaozhiConfig.agentId}
            onChange={(e) =>
              onXiaozhiConfigChange({ ...xiaozhiConfig, agentId: e.target.value })
            }
            placeholder="e.g. xiaozhi-agent-01"
            aria-label="Xiaozhi Agent ID"
          />
            </>
          )}
          <label className="field-label" htmlFor="xiaozhi-key-input">
            Your secret key (only while this app is open — never saved)
          </label>
          <div className="field-row">
            <input
              id="xiaozhi-key-input"
              type="password"
              className="text-input"
              value={xiaozhiConfig.apiKey}
              onChange={(e) =>
                onXiaozhiConfigChange({ ...xiaozhiConfig, apiKey: e.target.value })
              }
              placeholder={
                dryRun
                  ? 'Mock mode active (API key optional)'
                  : 'Paste your Xiaozhi API key (this session only)'
              }
              aria-label="Xiaozhi API Key"
              autoComplete="off"
            />
            <button
              type="button"
              className="btn-secondary"
              onClick={handleTestXiaozhi}
              disabled={xiaozhiBusy}
            >
              {xiaozhiBusy ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
              <span>{xiaozhiBusy ? 'Testing...' : 'Test if it works'}</span>
            </button>
          </div>
          {xiaozhiResult && (
            <div
              className={
                xiaozhiResult.status === 'ok'
                  ? 'cli-ok test-result'
                  : xiaozhiResult.status === 'unavailable'
                  ? 'cli-warn test-result'
                  : 'cli-warn test-result'
              }
              role="status"
            >
              {xiaozhiResult.status === 'ok' ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertTriangle size={16} />
              )}
              <div className="cli-title">{xiaozhiResult.message}</div>
            </div>
          )}

          {/* App Updates (Tauri updater) */}
          <div className="settings-section-title">
            <CloudDownload size={14} />
            <span>New versions of this app</span>
          </div>
          <p className="simple-hint">
            Press the button to see if a newer ProtoFlash is ready. You can ignore this most days.
          </p>
          {showAdvanced && (
            <>
          <label className="field-label" htmlFor="updater-endpoint-input">
            Where new versions live (internet address ending in latest.json)
          </label>
          <input
            id="updater-endpoint-input"
            type="url"
            className="text-input"
            value={updaterEndpoint}
            onChange={(e) => setUpdaterEndpoint(e.target.value)}
            placeholder="https://github.com/aryan-sonsurkar/protoflash-ide/releases/latest/download/latest.json"
            aria-label="Updater Manifest URL"
          />
            </>
          )}
          <div className="field-row">
            <button
              type="button"
              className="btn-secondary"
              onClick={handleCheckUpdates}
              disabled={updateBusy !== ''}
            >
              {updateBusy === 'checking' ? (
                <Loader2 size={14} className="spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              <span>{updateBusy === 'checking' ? 'Checking...' : 'Check for a new version'}</span>
            </button>
            {updateInfo?.state === 'available' && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleDownloadUpdate}
                disabled={updateBusy !== ''}
              >
                {updateBusy === 'installing' ? (
                  <Loader2 size={14} className="spin" />
                ) : (
                  <Download size={14} />
                )}
                <span>
                  {updateBusy === 'installing'
                    ? `Installing${updateInfo.progressPercent != null ? ` (${updateInfo.progressPercent}%)` : '...'}`
                    : 'Download & Install'}
                </span>
              </button>
            )}
          </div>
          {updateInfo && (
            <div
              className={
                updateInfo.state === 'error'
                  ? 'cli-warn test-result'
                  : 'cli-ok test-result'
              }
              role="status"
            >
              {updateInfo.state === 'error' ? (
                <AlertTriangle size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
              <div>
                <div className="cli-title">{updateInfo.message}</div>
                {updateInfo.releaseNotes && (
                  <div className="cli-meta">{updateInfo.releaseNotes}</div>
                )}
                {updateInfo.state === 'downloading' && updateInfo.progressPercent != null && (
                  <div className="cli-meta">Downloading… {updateInfo.progressPercent}%</div>
                )}
              </div>
            </div>
          )}

          <div className="field-row">
            <button
              type="button"
              className="mini-btn"
              onClick={() => setShowAdvanced((prev) => !prev)}
              aria-expanded={showAdvanced}
              title="Show the grown-up settings (teacher only)"
            >
              <span>{showAdvanced ? 'Hide advanced settings' : 'Advanced settings (for teachers)'}</span>
            </button>
          </div>

          {showAdvanced && (
          <div className="help-box">
            <div className="help-title">ESP32 Core Setup (run once in terminal)</div>
            <pre className="help-pre">
{`arduino-cli config init
arduino-cli config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index
arduino-cli core install esp32:esp32`}
            </pre>
          </div>
          )}
        </div>
      </div>
    </div>
  );
};
