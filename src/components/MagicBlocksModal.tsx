import React, { useState } from 'react';
import { Bot, HelpCircle, KeyRound, Loader2, Mic, MicOff, Sparkles, Wand2, X } from 'lucide-react';
import { convertPlainEnglishWithAiFallback } from '../services/nlToBlocks';
import type { AiAgentConfig, TargetBoard } from '../types/ide';

interface MagicBlocksModalProps {
  open: boolean;
  board: TargetBoard;
  aiConfig: AiAgentConfig;
  dryRun: boolean;
  onClose: () => void;
  onOpenAiSetup: () => void;
  onOpenApiGuide: () => void;
  onApplyBlocks: (workspaceState: Record<string, unknown>, summary: string) => void;
}

const QUICK_IDEAS = [
  'Blink LED 5 times',
  'Smart street light',
  'Intruder alarm',
  'Turn LED on, wait 1 second, turn LED off, beep buzzer',
  'Show heart on micro:bit',
  'Ultrasonic distance alert',
];

export const MagicBlocksModal: React.FC<MagicBlocksModalProps> = ({
  open,
  board,
  aiConfig,
  dryRun,
  onClose,
  onOpenAiSetup,
  onOpenApiGuide,
  onApplyBlocks,
}) => {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [building, setBuilding] = useState(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  if (!open) return null;

  const hasApiKey = Boolean(aiConfig.apiKey.trim());

  const handleBuild = async () => {
    if (!text.trim() || building) return;
    setBuilding(true);
    setApiNotice(null);
    try {
      const res = await convertPlainEnglishWithAiFallback({
        prompt: text,
        board,
        aiConfig,
        dryRun,
      });
      if (!res.matched && !hasApiKey) {
        setApiNotice(
          `I don't know "${text.trim()}" yet! Add an AI API key in Milo AI so I can build custom ideas, or pick a quick idea above.`
        );
        return;
      }
      onApplyBlocks(res.workspaceState, res.summary);
      onClose();
    } finally {
      setBuilding(false);
    }
  };

  const handleMic = () => {
    const Win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Rec = Win.SpeechRecognition || Win.webkitSpeechRecognition;
    if (!Rec) {
      setText('Blink LED 5 times');
      return;
    }
    const rec = new Rec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript || '';
      if (spoken) setText(spoken);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="magic-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Magic Blocks"
      >
        <div className="magic-modal-header">
          <div className="magic-modal-title-row">
            <div className="magic-wand-badge">
              <Wand2 size={18} />
            </div>
            <div>
              <h3>Describe What You Want — I'll Build the Blocks!</h3>
              <p>Type or speak in plain English for your {board.toUpperCase()}</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close Magic Blocks"
          >
            <X size={16} />
          </button>
        </div>

        <div className="magic-chips-row">
          {QUICK_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              className="milo-chip-btn"
              onClick={() => setText(idea)}
            >
              {idea}
            </button>
          ))}
        </div>

        <div className="magic-input-wrap">
          <textarea
            className="magic-textarea"
            rows={3}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (apiNotice) setApiNotice(null);
            }}
            placeholder="Example: Smart street light, or Read temperature and beep buzzer..."
            autoFocus
          />

          {apiNotice ? (
            <div className="magic-api-alert" role="alert">
              <div className="magic-api-alert-text">
                <KeyRound size={16} />
                <span>{apiNotice}</span>
              </div>
              <div className="magic-alert-actions">
                <button
                  type="button"
                  className="magic-api-setup-btn"
                  onClick={() => {
                    onClose();
                    onOpenAiSetup();
                  }}
                >
                  <Bot size={14} />
                  <span>Add API Key in Milo AI</span>
                </button>
                <button
                  type="button"
                  className="magic-guide-btn"
                  onClick={onOpenApiGuide}
                >
                  <HelpCircle size={14} />
                  <span>How to get an API key?</span>
                </button>
              </div>
            </div>
          ) : !hasApiKey ? (
            <div className="magic-api-hint">
              <KeyRound size={14} />
              <span>
                Quick ideas work offline! For custom commands, add an API key in{' '}
                <button
                  type="button"
                  className="magic-inline-link"
                  onClick={() => {
                    onClose();
                    onOpenAiSetup();
                  }}
                >
                  Milo AI
                </button>{' '}
                (
                <button
                  type="button"
                  className="magic-inline-link"
                  onClick={onOpenApiGuide}
                >
                  How to get one?
                </button>
                ).
              </span>
            </div>
          ) : null}
          <div className="magic-actions-row">
            <button
              type="button"
              className={`magic-mic-btn ${listening ? 'listening' : ''}`}
              onClick={handleMic}
              title="Speak your idea"
            >
              {listening ? <MicOff size={16} /> : <Mic size={16} />}
              <span>{listening ? 'Listening...' : 'Speak'}</span>
            </button>

            <button
              type="button"
              className="magic-build-btn"
              onClick={() => void handleBuild()}
              disabled={!text.trim() || building}
            >
              {building ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
              <span>{building ? 'Building...' : 'Build Blocks!'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
