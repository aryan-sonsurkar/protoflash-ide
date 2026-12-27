import React, { useMemo, useState } from 'react';
import {
  Bot,
  Check,
  CloudUpload,
  HelpCircle,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AI_PROVIDER_PRESETS,
  computeLineDiff,
  requestAiCodePatch,
} from '../services/aiAgentBridge';
import type {
  AiAgentConfig,
  AiProviderId,
  CodeLanguage,
  OtaConfig,
  TargetBoard,
} from '../types/ide';

interface AiAgentDrawerProps {
  open: boolean;
  onClose: () => void;
  targetBoard: TargetBoard;
  language: CodeLanguage;
  currentCode: string;
  dryRun: boolean;
  aiConfig: AiAgentConfig;
  onAiConfigChange: (config: AiAgentConfig) => void;
  otaConfig: OtaConfig;
  onOtaConfigChange: (config: OtaConfig) => void;
  onApplyCode: (code: string) => void;
  onRunAgentOtaPipeline: (prompt: string) => Promise<void>;
  onOpenApiGuide?: () => void;
  pipelineBusy: boolean;
}

export const AiAgentDrawer: React.FC<AiAgentDrawerProps> = ({
  open,
  onClose,
  targetBoard,
  language,
  currentCode,
  dryRun,
  aiConfig,
  onAiConfigChange,
  otaConfig,
  onOtaConfigChange,
  onApplyCode,
  onRunAgentOtaPipeline,
  onOpenApiGuide,
  pipelineBusy,
}) => {
  const [prompt, setPrompt] = useState('');
  const [proposedCode, setProposedCode] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvancedAi, setShowAdvancedAi] = useState(false);
  const [showApiSetup, setShowApiSetup] = useState(false);

  const quickPrompts = [
    { label: 'Blink LED', text: `Make the built-in LED on my ${targetBoard.toUpperCase()} blink on and off every second.` },
    { label: 'Read a Sensor', text: `Read a sensor value and print it to the Serial Monitor every 500ms.` },
    { label: 'Fix My Code', text: `Check my current ${language.toUpperCase()} code for any mistakes and explain how to fix it simply.` },
  ];

  const diffLines = useMemo(() => {
    if (proposedCode === null) return [];
    return computeLineDiff(currentCode, proposedCode);
  }, [currentCode, proposedCode]);

  if (!open) return null;

  const handleProviderChange = (provider: AiProviderId) => {
    const preset = AI_PROVIDER_PRESETS[provider];
    onAiConfigChange({
      ...aiConfig,
      provider,
      baseUrl: preset.defaultBaseUrl,
      model: preset.defaultModel,
    });
  };

  const otaCapableBoard = targetBoard === 'esp32' || targetBoard === 'xiao-esp32';

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const next = await requestAiCodePatch({
        config: aiConfig,
        prompt,
        currentCode,
        board: targetBoard,
        language,
        dryRun,
      });
      setProposedCode(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleApply = () => {
    if (proposedCode === null) return;
    onApplyCode(proposedCode);
    setProposedCode(null);
  };

  return (
    <aside className="ai-drawer" aria-label="AI Coding & Remote OTA">
      <div className="panel-header">
        <div className="panel-title-group">
          <Bot size={16} className="accent-icon" />
          <span className="panel-title">
            Milo — Your Coding Helper
          </span>
        </div>
        <button
          type="button"
          className="ghost-icon-btn"
          onClick={onClose}
          aria-label="Close AI Drawer"
        >
          <X size={15} />
        </button>
      </div>

      <div className="ai-drawer-body">
        <div className="help-box">
          <div className="help-title">Hi! I'm Milo, your coding helper.</div>
          <p className="simple-hint">
            Pick a quick idea below or tell me what you want your {targetBoard.toUpperCase()} to do!
          </p>
          <div className="milo-quick-chips">
            {quickPrompts.map((qp) => (
              <button
                key={qp.label}
                type="button"
                className="milo-chip-btn"
                onClick={() => setPrompt(qp.text)}
              >
                {qp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Prompt */}
        <div className="ai-section">
          <div className="ai-section-title">Tell Milo what you want to build</div>
          <textarea
            className="ai-prompt"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`Tell Milo what you want your ${targetBoard.toUpperCase()} to do...`}
          />
          <div className="ai-btn-row">
            <button
              type="button"
              className="milo-ask-btn"
              onClick={handleGenerate}
              disabled={generating || pipelineBusy || !prompt.trim()}
            >
              {generating ? (
                <Loader2 size={14} className="spin" />
              ) : (
                <Sparkles size={14} />
              )}
              <span>{generating ? 'Thinking...' : 'Ask Milo'}</span>
            </button>

            <button
              type="button"
              className="flash-cta btn-sm"
              onClick={() => onRunAgentOtaPipeline(prompt)}
              disabled={
                generating ||
                pipelineBusy ||
                !prompt.trim() ||
                !otaCapableBoard ||
                language !== 'cpp'
              }
              title={
                otaCapableBoard && language === 'cpp'
                  ? 'Ask Milo, check the code, then send it to your board over Wi-Fi'
                  : 'Sending by Wi-Fi works only with ESP32 / XIAO ESP32 boards in Blocks/C++ mode'
              }
            >
              {pipelineBusy ? (
                <Loader2 size={13} className="spin" />
              ) : (
                <Play size={13} />
              )}
              <span>Ask + Send Wi-Fi</span>
            </button>
          </div>
          {error && <div className="ai-error">{error}</div>}
        </div>

        {/* Diff Preview */}
        {proposedCode !== null && (
          <div className="ai-section">
            <div className="ai-diff-header">
              <span className="ai-section-title">Milo's Code Idea</span>
              <div className="ai-btn-row">
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setProposedCode(null)}
                >
                  Discard
                </button>
                <button
                  type="button"
                  className="milo-apply-btn"
                  onClick={handleApply}
                >
                  <Check size={13} />
                  <span>Apply to My Project</span>
                </button>
              </div>
            </div>
            <pre className="ai-diff-box" aria-label="Generated Code Diff">
              {diffLines.map((line, idx) => (
                <div key={idx} className={`diff-line diff-${line.type}`}>
                  <span className="diff-sigil">
                    {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : ' '}
                  </span>
                  <span>{line.text}</span>
                </div>
              ))}
            </pre>
          </div>
        )}

        <button
          type="button"
          className="advanced-toggle-btn"
          onClick={() => setShowApiSetup((prev) => !prev)}
        >
          {showApiSetup ? '▾ Hide API Key & Wi-Fi Setup' : '▸ API Key & Wi-Fi Setup'}
        </button>

        {showApiSetup && (
          <>
            {/* Helper (AI provider) connection */}
            <div className="ai-section">
              <div className="ai-diff-header">
                <div className="ai-section-title">Connect AI Helper (API Key)</div>
                {onOpenApiGuide && (
                  <button
                    type="button"
                    className="magic-inline-link"
                    onClick={onOpenApiGuide}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <HelpCircle size={12} />
                    <span>How to get a key?</span>
                  </button>
                )}
              </div>
              <div className="ai-grid-2">
                <select
                  className="ai-input"
                  value={aiConfig.provider}
                  onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
                  aria-label="AI Provider"
                >
                  <option value="openrouter">OpenRouter</option>
                  <option value="nvidia">NVIDIA NIM</option>
                  <option value="openai">OpenAI / GPT</option>
                  <option value="anthropic">Anthropic / Claude</option>
                  <option value="custom">Custom (OpenAI-Compat)</option>
                </select>
                {showAdvancedAi && (
                <input
                  type="text"
                  className="ai-input"
                  value={aiConfig.model}
                  onChange={(e) =>
                    onAiConfigChange({ ...aiConfig, model: e.target.value })
                  }
                  placeholder="Model ID (advanced)"
                  aria-label="Model ID"
                />
                )}
              </div>
              {showAdvancedAi && (
              <input
                type="url"
                className="ai-input"
                value={aiConfig.baseUrl}
                onChange={(e) =>
                  onAiConfigChange({ ...aiConfig, baseUrl: e.target.value })
                }
                placeholder={AI_PROVIDER_PRESETS[aiConfig.provider].defaultBaseUrl}
                aria-label="HTTPS Base URL"
              />
              )}
              {showAdvancedAi && aiConfig.baseUrl.trim() && !aiConfig.baseUrl.trim().startsWith('https://') && (
                <div className="ai-error">This address must start with https:// (the safe lock-on word)</div>
              )}
              <button
                type="button"
                className="mini-btn"
                onClick={() => setShowAdvancedAi((prev) => !prev)}
                aria-expanded={showAdvancedAi}
                title="Advanced model and URL settings"
              >
                <span>{showAdvancedAi ? 'Hide advanced helper settings' : 'Advanced helper settings'}</span>
              </button>
              <div className="field-row">
                <input
                  type="password"
                  className="ai-input"
                  value={aiConfig.apiKey}
                  onChange={(e) =>
                    onAiConfigChange({ ...aiConfig, apiKey: e.target.value })
                  }
                  placeholder={
                    dryRun
                      ? 'Mock mode active (API key optional)'
                      : 'Paste your own API key (session-only)'
                  }
                  aria-label="API Key"
                />
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => onAiConfigChange({ ...aiConfig, apiKey: '' })}
                  disabled={!aiConfig.apiKey}
                  title="Forget the key (it is only kept while the app is open)"
                >
                  Forget key
                </button>
              </div>
            </div>

            {/* Remote OTA (Anywhere) Config */}
            <div className="ai-section">
              <div className="ai-section-title">
                <CloudUpload size={13} className="accent-icon" />
                <span>Send by Wi-Fi (ESP32 boards only)</span>
              </div>
              <input
                type="url"
                className="ai-input"
                value={otaConfig.endpoint}
                onChange={(e) =>
                  onOtaConfigChange({ ...otaConfig, endpoint: e.target.value })
                }
                placeholder="https://ota-broker.example.com/api/v1"
                aria-label="Remote OTA HTTPS Endpoint"
              />
              <div className="ai-grid-2">
                <input
                  type="text"
                  className="ai-input"
                  value={otaConfig.deviceId}
                  onChange={(e) =>
                    onOtaConfigChange({ ...otaConfig, deviceId: e.target.value })
                  }
                  placeholder="Device ID (e.g. esp32-lab-01)"
                  aria-label="OTA Device ID"
                />
                <input
                  type="password"
                  className="ai-input"
                  value={otaConfig.authToken}
                  onChange={(e) =>
                    onOtaConfigChange({ ...otaConfig, authToken: e.target.value })
                  }
                  placeholder="Bearer Auth Token"
                  aria-label="OTA Auth Token"
                />
              </div>
              <label className="autoscroll-toggle">
                <input
                  type="checkbox"
                  checked={otaConfig.verifySha256}
                  onChange={(e) =>
                    onOtaConfigChange({ ...otaConfig, verifySha256: e.target.checked })
                  }
                />
                <ShieldCheck size={13} className="accent-icon" />
                <span>Verify SHA-256 checksum</span>
              </label>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
