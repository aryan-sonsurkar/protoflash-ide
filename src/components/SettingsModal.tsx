import React, { useState } from 'react';
import {
  Check,
  CloudDownload,
  Cpu,
  Download,
  Info,
  Loader2,
  Music,
  Paintbrush,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AppUpdateInfo,
  CliStatus,
  ThemeMode,
  XiaozhiConfig,
} from '../types/ide';
import {
  checkForAppUpdate,
  downloadAndInstallAppUpdate,
  resolveUpdaterEndpoint,
  saveUpdaterEndpoint,
} from '../services/updaterBridge';

type SettingsTab = 'sounds' | 'theme' | 'board' | 'about';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  soundVolume: number;
  onSoundVolumeChange: (volume: number) => void;
  hasAvailablePort: boolean;
  selectedBoardName: string;
  selectedPort: string;
  customCliPath: string;
  onCustomCliPathChange: (path: string) => void;
  cliStatus: CliStatus | null;
  onRecheckCli: () => void;
  dryRun: boolean;
  onToggleDryRun: () => void;
  xiaozhiConfig: XiaozhiConfig;
  onXiaozhiConfigChange: (config: XiaozhiConfig) => void;
  onPlayClickSound?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  theme,
  onSelectTheme,
  soundVolume,
  onSoundVolumeChange,
  hasAvailablePort,
  onPlayClickSound,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('sounds');
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateBusy, setUpdateBusy] = useState<'' | 'checking' | 'installing'>('');

  if (!open) return null;

  const handleTabChange = (tab: SettingsTab) => {
    onPlayClickSound?.();
    setActiveTab(tab);
  };

  const handleCheckUpdates = async () => {
    saveUpdaterEndpoint(resolveUpdaterEndpoint());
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
      <div
        className="pf-settings-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
      >
        <div className="pf-settings-header">
          <h2>SETTINGS</h2>
          <button
            type="button"
            className="pf-settings-close"
            onClick={() => {
              onPlayClickSound?.();
              onClose();
            }}
            aria-label="Close settings"
          >
            <X size={16} />
          </button>
        </div>

        <div className="pf-settings-layout">
          <aside className="pf-settings-sidebar">
            <nav className="pf-settings-nav">
              <button
                type="button"
                className={`pf-settings-nav-btn ${activeTab === 'sounds' ? 'active' : ''}`}
                onClick={() => handleTabChange('sounds')}
              >
                <Music size={15} />
                <span>SOUNDS</span>
              </button>
              <button
                type="button"
                className={`pf-settings-nav-btn ${activeTab === 'theme' ? 'active' : ''}`}
                onClick={() => handleTabChange('theme')}
              >
                <Paintbrush size={15} />
                <span>THEME</span>
              </button>
              <button
                type="button"
                className={`pf-settings-nav-btn ${activeTab === 'board' ? 'active' : ''}`}
                onClick={() => handleTabChange('board')}
              >
                <Cpu size={15} />
                <span>BOARD</span>
              </button>
              <button
                type="button"
                className={`pf-settings-nav-btn ${activeTab === 'about' ? 'active' : ''}`}
                onClick={() => handleTabChange('about')}
              >
                <Info size={15} />
                <span>ABOUT</span>
              </button>
            </nav>

            <div className="pf-settings-gear-deco" aria-hidden="true">
              <svg width="110" height="110" viewBox="0 0 100 100" fill="none">
                <path
                  d="M42 8h16l3 11a31 31 0 0 1 9 4l10-6 11 11-6 10a31 31 0 0 1 4 9l11 3v16l-11 3a31 31 0 0 1-4 9l6 10-11 11-10-6a31 31 0 0 1-9 4l-3 11H42l-3-11a31 31 0 0 1-9-4l-10 6-11-11 6-10a31 31 0 0 1-4-9L0 58V42l11-3a31 31 0 0 1 4-9L9 20l11-11 10 6a31 31 0 0 1 9-4l3-11Z"
                  stroke="currentColor"
                  strokeWidth="3.5"
                />
                <circle cx="50" cy="50" r="16" stroke="currentColor" strokeWidth="3.5" />
              </svg>
            </div>
          </aside>

          <section className="pf-settings-panel">
            {activeTab === 'sounds' && (
              <div className="pf-settings-tab-content">
                <h3 className="pf-settings-panel-title">Sound effects</h3>
                <div className="pf-sound-slider-box">
                  {soundVolume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={soundVolume}
                    onChange={(e) => onSoundVolumeChange(Number(e.target.value))}
                    className="pf-range-slider"
                    aria-label="Sound effects volume"
                  />
                </div>
                <div className="pf-settings-watermark" aria-hidden="true">
                  <Music size={140} />
                </div>
              </div>
            )}

            {activeTab === 'theme' && (
              <div className="pf-settings-tab-content">
                <h3 className="pf-settings-panel-title">Application Theme</h3>
                <div className="pf-theme-grid">
                  <button
                    type="button"
                    className={`pf-theme-card pf-theme-light ${theme === 'light' ? 'selected' : ''}`}
                    onClick={() => {
                      onPlayClickSound?.();
                      onSelectTheme('light');
                    }}
                  >
                    <div className="pf-theme-card-top">
                      <span>LIGHT</span>
                      <span className={`pf-theme-check ${theme === 'light' ? 'checked' : ''}`}>
                        {theme === 'light' && <Check size={12} />}
                      </span>
                    </div>
                    <svg className="pf-theme-art" viewBox="0 0 140 80" fill="none" aria-hidden="true">
                      <circle cx="100" cy="48" r="24" fill="#facc15" />
                      <polygon points="100,12 106,22 94,22" fill="#ec4899" />
                      <polygon points="72,22 82,27 74,35" fill="#7c3aed" />
                      <polygon points="62,48 72,43 72,53" fill="#ec4899" />
                      <polygon points="128,22 120,31 130,36" fill="#7c3aed" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    className={`pf-theme-card pf-theme-dark ${theme === 'dark' ? 'selected' : ''}`}
                    onClick={() => {
                      onPlayClickSound?.();
                      onSelectTheme('dark');
                    }}
                  >
                    <div className="pf-theme-card-top">
                      <span>DARK</span>
                      <span className={`pf-theme-check ${theme === 'dark' ? 'checked' : ''}`}>
                        {theme === 'dark' && <Check size={12} />}
                      </span>
                    </div>
                    <svg className="pf-theme-art" viewBox="0 0 140 80" fill="none" aria-hidden="true">
                      <path
                        d="M95 16a24 24 0 1 0 24 40 20 20 0 1 1-24-40Z"
                        fill="#facc15"
                      />
                      <path d="M40 42l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" fill="#ec4899" />
                      <path d="M62 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#7c3aed" />
                      <path d="M72 60l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#ec4899" />
                    </svg>
                  </button>
                </div>
                <div className="pf-settings-watermark" aria-hidden="true">
                  <Paintbrush size={140} />
                </div>
              </div>
            )}

            {activeTab === 'board' && (
              <div className="pf-settings-tab-content pf-board-tab">
                <h3 className="pf-settings-panel-title">About Board</h3>
                <div className="pf-board-hero">
                  <div className="pf-board-hero-box">
                    <Cpu size={64} />
                    <span>
                      {hasAvailablePort ? 'Connect a Board' : 'No board connected'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="pf-settings-tab-content">
                <h3 className="pf-settings-panel-title">About the App</h3>
                <p className="pf-about-copy">
                  This app is built by Protoflash exclusively for their products. The motive of the
                  app is to provide a fun, simple, and easy coding experience for users, especially
                  kids and teens.
                </p>
                <div className="pf-about-actions">
                  <div className="pf-version-pill">V 1.1</div>
                  <button
                    type="button"
                    className="pf-update-btn"
                    onClick={handleCheckUpdates}
                    disabled={updateBusy !== ''}
                  >
                    {updateBusy === 'checking' ? (
                      <Loader2 size={14} className="spin" />
                    ) : (
                      <CloudDownload size={14} />
                    )}
                    <span>
                      {updateBusy === 'checking' ? 'Checking...' : 'Check for Updates'}
                    </span>
                  </button>
                  {updateInfo?.state === 'available' && (
                    <button
                      type="button"
                      className="pf-update-install-btn"
                      onClick={handleDownloadUpdate}
                      disabled={updateBusy !== ''}
                    >
                      <Download size={14} />
                      <span>Install v{updateInfo.availableVersion}</span>
                    </button>
                  )}
                </div>
                {updateInfo && (
                  <div
                    className={
                      updateInfo.state === 'error' ? 'cli-warn test-result' : 'cli-ok test-result'
                    }
                    role="status"
                  >
                    <div className="cli-title">{updateInfo.message}</div>
                  </div>
                )}
                <div className="pf-settings-watermark" aria-hidden="true">
                  <div className="pf-about-watermark-i">i</div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
