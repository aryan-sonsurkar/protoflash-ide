import React from 'react';
import { ExternalLink, KeyRound, ShieldCheck, X } from 'lucide-react';

interface ApiKeyGuideModalProps {
  open: boolean;
  onClose: () => void;
}

const PROVIDERS = [
  {
    name: 'OpenRouter (Free models available)',
    url: 'https://openrouter.ai/keys',
    note: 'Great for beginners & teens — has free-tier models.',
  },
  {
    name: 'NVIDIA NIM',
    url: 'https://build.nvidia.com/',
    note: 'Includes free starter credits for testing.',
  },
  {
    name: 'OpenAI (GPT)',
    url: 'https://platform.openai.com/api-keys',
    note: 'Official OpenAI API keys.',
  },
  {
    name: 'Anthropic (Claude)',
    url: 'https://console.anthropic.com/settings/keys',
    note: 'Official Claude API keys.',
  },
];

export const ApiKeyGuideModal: React.FC<ApiKeyGuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="guide-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="How to Get an AI API Key"
      >
        <div className="guide-modal-header">
          <div className="guide-title-row">
            <div className="guide-icon-badge">
              <KeyRound size={18} />
            </div>
            <div>
              <h3>How to Get an AI API Key</h3>
              <p>Takes ~1 minute — paste it into Milo AI to unlock custom ideas</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close guide"
          >
            <X size={16} />
          </button>
        </div>

        <ol className="guide-steps-list">
          <li>
            <strong>Pick a provider below</strong> and sign in (OpenRouter is great if you want
            free-tier models).
          </li>
          <li>
            Click <strong>Create API Key</strong> and copy the key it gives you.
          </li>
          <li>
            Open <strong>Milo AI</strong> → <strong>API Key &amp; Wi-Fi Setup</strong> and paste
            your key.
          </li>
        </ol>

        <div className="guide-links-grid">
          {PROVIDERS.map((p) => (
            <a
              key={p.name}
              href={p.url}
              target="_blank"
              rel="noreferrer"
              className="guide-provider-card"
            >
              <div className="guide-provider-top">
                <span>{p.name}</span>
                <ExternalLink size={14} />
              </div>
              <div className="guide-provider-note">{p.note}</div>
            </a>
          ))}
        </div>

        <div className="guide-safety-note">
          <ShieldCheck size={15} />
          <span>Your key stays on your device in this browser session and is never shared.</span>
        </div>
      </div>
    </div>
  );
};
