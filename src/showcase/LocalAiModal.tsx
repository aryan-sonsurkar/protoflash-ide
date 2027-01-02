import { useEffect, useState } from 'react';
import { Bot, Check, Copy, Cpu, Loader2, Send, Sparkles, X } from 'lucide-react';
import type { Board } from './data';
import { Modal } from './ui';

interface LocalAiModalProps {
  board: Board;
  currentCode: string;
  canApplyCode: boolean;
  onApplyCode: (code: string) => void;
  onClose: () => void;
}

const RECOMMENDED_MODELS = [
  { id: 'qwen2.5-coder:3b', label: 'Qwen 2.5 Coder 3B (~1.9 GB · Best for Embedded C++)' },
  { id: 'llama3.2:3b', label: 'Llama 3.2 3B (~2.0 GB · General & Fast)' },
  { id: 'qwen2.5-coder:7b', label: 'Qwen 2.5 Coder 7B (~4.7 GB · Deepest C++ Reasoning)' },
];

export function LocalAiModal({
  board,
  currentCode,
  canApplyCode,
  onApplyCode,
  onClose,
}: LocalAiModalProps) {
  const [model, setModel] = useState(
    () => localStorage.getItem('protoflash_local_ai_model') || RECOMMENDED_MODELS[0].id
  );
  const [ollamaOnline, setOllamaOnline] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('http://127.0.0.1:11434/api/tags')
      .then((r) => {
        if (active) setOllamaOnline(r.ok);
      })
      .catch(() => {
        if (active) setOllamaOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const askLocalAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError('');
    setReply('');
    try {
      const res = await fetch('http://127.0.0.1:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          messages: [
            {
              role: 'system',
              content: `You are ProtoFlash AI, an embedded C++ & microcontroller assistant for ${board.name} (${board.fqbn}, ${board.voltage}, built-in LED ${board.ledPin}). Keep explanations concise for students and output clean, compile-ready Arduino C++ when asked for code.`,
            },
            {
              role: 'user',
              content: `Current sketch:\n\`\`\`cpp\n${currentCode.slice(0, 2500)}\n\`\`\`\n\nQuestion: ${prompt.trim()}`,
            },
          ],
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Ollama returned ${res.status}: ${body.slice(0, 180)}`);
      }
      const data = (await res.json()) as { message?: { content?: string } };
      setReply(data.message?.content || 'No response received.');
      setOllamaOnline(true);
    } catch (err) {
      setError(
        `Could not reach local AI (${String(err)}). Make sure Ollama is running and "${model}" is pulled.`
      );
      setOllamaOnline(false);
    } finally {
      setLoading(false);
    }
  };

  const extractCpp = (text: string): string | null => {
    const m = text.match(/```(?:cpp|c\+\+|ino|arduino)?\s*\n([\s\S]*?)```/i);
    return m ? m[1].trim() + '\n' : null;
  };

  const pullCmd = `ollama pull ${model}`;
  const extracted = reply ? extractCpp(reply) : null;

  return (
    <Modal onClose={onClose} width="max-w-2xl">
      <div className="flex items-center justify-between border-b border-edge px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-flame/15 text-flame">
            <Bot size={16} />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              AI Coding Assistant (Local Llama / Qwen)
            </h2>
            <p className="text-xs text-slate-400">
              Offline embedded C++ helper for {board.name} · Powered by local Ollama
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-card hover:text-slate-200"
        >
          <X size={16} />
        </button>
      </div>

      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-edge bg-ink p-3">
          <div className="flex items-center gap-2 text-xs">
            <Cpu size={14} className="text-flame" />
            <select
              value={model}
              onChange={(e) => {
                setModel(e.target.value);
                localStorage.setItem('protoflash_local_ai_model', e.target.value);
              }}
              className="rounded-lg border border-edge bg-panel px-2.5 py-1 text-xs font-semibold text-slate-200 focus:border-flame focus:outline-none"
            >
              {RECOMMENDED_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              ollamaOnline
                ? 'bg-emerald-500/15 text-emerald-400'
                : ollamaOnline === false
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'bg-card text-slate-400'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                ollamaOnline ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {ollamaOnline ? 'Local AI Ready' : ollamaOnline === false ? 'Ollama Offline' : 'Checking…'}
          </span>
        </div>

        {ollamaOnline === false && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <span>
              Run <code className="font-mono font-semibold">{pullCmd}</code> once to install this
              offline model (~2 GB, fits 6 GB VRAM / 16 GB RAM).
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(pullCmd);
                setCopiedCmd(true);
                setTimeout(() => setCopiedCmd(false), 1500);
              }}
              className="flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/40 px-2.5 py-1 font-semibold hover:bg-amber-500/20"
            >
              {copiedCmd ? <Check size={12} /> : <Copy size={12} />}
              {copiedCmd ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}

        <form onSubmit={askLocalAi} className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`Ask about ${board.name} pins, sensors, or C++ code…`}
            className="min-w-0 flex-1 rounded-xl border border-edge bg-ink px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-flame focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="btn-flame flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Ask AI
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {reply && (
          <div className="space-y-2.5">
            <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-edge bg-ink p-3.5 font-mono text-xs leading-relaxed text-slate-200">
              {reply}
            </div>
            {extracted && canApplyCode && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onApplyCode(extracted);
                    onClose();
                  }}
                  className="btn-flame flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold"
                >
                  <Sparkles size={13} />
                  Apply Code to Editor
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
