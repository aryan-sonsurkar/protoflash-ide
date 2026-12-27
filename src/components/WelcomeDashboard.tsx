import React, { useState } from 'react';
import { Briefcase, Gamepad2, Settings, Sparkles } from 'lucide-react';
import { BrandMark } from './BrandMark';
import type { StarterTemplate } from '../types/ide';

export type WelcomeMode = 'blocks' | 'python' | 'cpp';
type DashboardTab = 'code' | 'aibox' | 'games';

interface WelcomeDashboardProps {
  onSelectMode: (mode: WelcomeMode) => void;
  onOpenProject: () => void;
  onOpenSettings: () => void;
  onLaunchAiBox: () => void;
  gameTemplates: StarterTemplate[];
  onLoadGameTemplate: (template: StarterTemplate) => void;
  onPlayClickSound?: () => void;
}

const BlocksIcon: React.FC = () => (
  <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
    <path
      d="M14 14h44a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H37l-4 4-4-4H14a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4Z"
      fill="#18181b"
      stroke="#ff7700"
      strokeWidth="2.5"
    />
    <circle cx="44" cy="22" r="2.5" fill="#fbbf24" />
    <circle cx="51" cy="22" r="2.5" fill="#fbbf24" />
    <path
      d="M14 31h15l4 4 4-4h21a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H37l-4 4-4-4H14a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4Z"
      fill="#18181b"
      stroke="#38bdf8"
      strokeWidth="2.5"
    />
    <circle cx="44" cy="39" r="2.5" fill="#f472b6" />
    <circle cx="51" cy="39" r="2.5" fill="#f472b6" />
    <path
      d="M14 48h15l4 4 4-4h21a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4Z"
      fill="#18181b"
      stroke="#34d399"
      strokeWidth="2.5"
    />
    <polygon points="48,52 52,58 44,58" fill="#a78bfa" />
  </svg>
);

const PythonIcon: React.FC = () => (
  <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
    <path
      d="M35 12c-8 0-13 4-13 10v6h14v3H18c-5 0-9 4-9 10s4 10 9 10h6v-6c0-5 4-9 9-9h12c4 0 7-3 7-7V22c0-6-5-10-17-10Z"
      fill="#18181b"
      stroke="#38bdf8"
      strokeWidth="2.5"
    />
    <circle cx="29" cy="19" r="2.3" fill="#fbbf24" />
    <path
      d="M37 60c8 0 13-4 13-10v-6H36v-3h18c5 0 9-4 9-10s-4-10-9-10h-6v6c0 5-4 9-9 9H27c-4 0-7 3-7 7v7c0 6 5 10 17 10Z"
      fill="#18181b"
      stroke="#fbbf24"
      strokeWidth="2.5"
    />
    <circle cx="43" cy="53" r="2.3" fill="#f472b6" />
  </svg>
);

const CppIcon: React.FC = () => (
  <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
    <polygon
      points="36,10 58,23 58,49 36,62 14,49 14,23"
      fill="#18181b"
      stroke="#a78bfa"
      strokeWidth="2.5"
    />
    <path
      d="M35 27a10 10 0 1 0 0 18"
      stroke="#fbbf24"
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <path
      d="M42 36h8M46 32v8M52 36h6M55 33v6"
      stroke="#38bdf8"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
  </svg>
);

export const WelcomeDashboard: React.FC<WelcomeDashboardProps> = ({
  onSelectMode,
  onOpenProject,
  onOpenSettings,
  onLaunchAiBox,
  gameTemplates,
  onLoadGameTemplate,
  onPlayClickSound,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('code');

  const handleTab = (tab: DashboardTab) => {
    onPlayClickSound?.();
    setActiveTab(tab);
  };

  return (
    <div className="welcome-shell">
      <div className="welcome-pattern" aria-hidden="true" />

      <header className="welcome-header">
        <div className="welcome-brand">
          <BrandMark />
        </div>
        <div className="welcome-actions">
          <button
            type="button"
            className="welcome-icon-btn"
            onClick={() => {
              onPlayClickSound?.();
              onOpenProject();
            }}
            title="Open Project"
            aria-label="Open Project"
          >
            <Briefcase size={18} />
          </button>
          <button
            type="button"
            className="welcome-icon-btn"
            onClick={() => {
              onPlayClickSound?.();
              onOpenSettings();
            }}
            title="Settings"
            aria-label="Settings"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      <main className="welcome-main">
        {activeTab === 'code' && (
          <div className="welcome-cards-row">
            <button
              type="button"
              className="welcome-mode-card"
              onClick={() => {
                onPlayClickSound?.();
                onSelectMode('blocks');
              }}
            >
              <div className="welcome-mode-icon">
                <BlocksIcon />
              </div>
              <span className="welcome-mode-label">BLOCKS</span>
            </button>

            <button
              type="button"
              className="welcome-mode-card"
              onClick={() => {
                onPlayClickSound?.();
                onSelectMode('python');
              }}
            >
              <div className="welcome-mode-icon">
                <PythonIcon />
              </div>
              <span className="welcome-mode-label">PYTHON</span>
            </button>

            <button
              type="button"
              className="welcome-mode-card"
              onClick={() => {
                onPlayClickSound?.();
                onSelectMode('cpp');
              }}
            >
              <div className="welcome-mode-icon">
                <CppIcon />
              </div>
              <span className="welcome-mode-label">C++</span>
            </button>
          </div>
        )}

        {activeTab === 'aibox' && (
          <div className="welcome-cards-row">
            <button
              type="button"
              className="welcome-mode-card welcome-mode-card-wide"
              onClick={() => {
                onPlayClickSound?.();
                onLaunchAiBox();
              }}
            >
              <div className="welcome-mode-icon">
                <Sparkles size={52} color="#ff7700" />
              </div>
              <span className="welcome-mode-label">LAUNCH AI BOX</span>
              <span className="welcome-mode-sub">
                Ask Milo AI to generate &amp; explain hardware code
              </span>
            </button>
          </div>
        )}

        {activeTab === 'games' && (
          <div className="welcome-cards-row">
            {gameTemplates.slice(0, 3).map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="welcome-mode-card"
                onClick={() => {
                  onPlayClickSound?.();
                  onLoadGameTemplate(tpl);
                }}
              >
                <div className="welcome-mode-icon">
                  <Gamepad2 size={46} color="#34d399" />
                </div>
                <span className="welcome-mode-label">{tpl.badge}</span>
                <span className="welcome-mode-sub">{tpl.title}</span>
              </button>
            ))}
          </div>
        )}

        <nav className="welcome-segmented-bar" aria-label="Workspace mode">
          <button
            type="button"
            className={`welcome-seg-btn ${activeTab === 'code' ? 'active' : ''}`}
            onClick={() => handleTab('code')}
          >
            CODE
          </button>
          <button
            type="button"
            className={`welcome-seg-btn ${activeTab === 'aibox' ? 'active' : ''}`}
            onClick={() => handleTab('aibox')}
          >
            AI BOX
          </button>
          <button
            type="button"
            className={`welcome-seg-btn ${activeTab === 'games' ? 'active' : ''}`}
            onClick={() => handleTab('games')}
          >
            GAMES
          </button>
        </nav>
      </main>
    </div>
  );
};
