import type {
  AiAgentConfig,
  AiProviderId,
  CodeLanguage,
  DiffLine,
  TargetBoard,
} from '../types/ide';

export const AI_PROVIDER_PRESETS: Record<
  AiProviderId,
  { label: string; defaultBaseUrl: string; defaultModel: string }
> = {
  openrouter: {
    label: 'OpenRouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
  },
  nvidia: {
    label: 'NVIDIA NIM',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    defaultModel: 'meta/llama-3.1-70b-instruct',
  },
  openai: {
    label: 'OpenAI / GPT',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
  },
  anthropic: {
    label: 'Anthropic / Claude',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
  },
  custom: {
    label: 'Custom (OpenAI-Compatible)',
    defaultBaseUrl: 'https://api.example.com/v1',
    defaultModel: 'custom-model',
  },
};

const REQUEST_TIMEOUT_MS = 30000;

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:[a-zA-Z0-9_+-]+)?\s*\n([\s\S]*?)\n```$/);
  if (match) return match[1].trimEnd() + '\n';
  return trimmed + '\n';
}

function resolveEndpoint(baseUrl: string, provider: AiProviderId): string {
  const cleaned = baseUrl.trim().replace(/\/+$/, '');
  if (!cleaned.startsWith('https://')) {
    throw new Error(
      'Base URL must start with https:// (plain HTTP is blocked for security).'
    );
  }
  if (provider === 'anthropic') {
    return cleaned.endsWith('/messages') ? cleaned : `${cleaned}/messages`;
  }
  return cleaned.endsWith('/chat/completions')
    ? cleaned
    : `${cleaned}/chat/completions`;
}

function formatHttpError(
  status: number,
  body: string,
  providerLabel: string
): Error {
  if (status === 401 || status === 403) {
    return new Error(
      `${providerLabel} authentication failed (${status}). Check or replace your API key.`
    );
  }
  if (status === 429) {
    return new Error(
      `${providerLabel} rate limit exceeded (429). Wait a moment or switch provider/model.`
    );
  }
  return new Error(
    `${providerLabel} API error (${status}): ${body.slice(0, 220) || 'Unknown error'}`
  );
}

function buildSystemPrompt(board: TargetBoard, language: CodeLanguage): string {
  const boardDesc =
    board === 'esp32'
      ? 'IOT-FUNDA ESP32 (Arduino C++ or MicroPython)'
      : board === 'xiao-esp32'
      ? 'Seeed Studio XIAO ESP32S3 (Arduino C++ or MicroPython; onboard LED on GPIO21/LED_BUILTIN, native USB-C, WiFi via <WiFi.h>)'
      : board === 'uno'
      ? 'Arduino Uno ATmega328P (Arduino C++, 5V, <Servo.h>)'
      : board === 'nano'
      ? 'Arduino Nano ATmega328P (Arduino C++, 5V, <Servo.h>)'
      : 'BBC micro:bit (MicroPython `from microbit import *` or CODAL `MicroBit.h` C++)';

  const langLabel = language === 'python' ? 'Python / MicroPython' : 'C/C++';
  return [
    `You are Milo, a patient hardware tutor inside ProtoFlash IDE. You teach a 7th-grade student (about 12 years old) who is using this board for the first time.`,
    `Target board: ${boardDesc}.`,
    `How to teach:`,
    `- Use simple, everyday words. Short sentences. One idea at a time.`,
    `- Explain like a friend: compare new ideas to things the student already knows (a light switch, a doorbell, a flashlight).`,
    `- Give wiring and pin guidance safely and clearly: say exactly which pin to use, and always warn BEFORE changing wires or unplugging cables ("Stop. Turn it off first, then move the wire."). Never suggest risky or destructive commands, and never guess a pin you are unsure about — if unsure, say so and suggest asking a teacher.`,
    `- Keep every suggestion tied to THIS board only (${board}, ${langLabel}). Do not use parts or pins this board does not have.`,
    `- Avoid walls of compiler jargon. If something might go wrong, say what to check in plain words.`,
    `What to return: ONLY the complete, ready-to-run ${langLabel} source code with no markdown explanation outside the code.`,
    `Inside the code, be a good tutor: start with a short, friendly comment that says what the program does in one simple sentence, comment each step in plain words a 12-year-old understands, and end with a comment block starting exactly "TRY THIS NEXT:" containing 2-3 tiny checks the student can do with their hands (for example: "1. Watch the little light. 2. Open the Serial Monitor and look for the words. 3. Tell your teacher what you saw.").`,
  ].join(' ');
}

function simulateOfflineAgentPatch(
  prompt: string,
  currentCode: string,
  board: TargetBoard,
  language: CodeLanguage
): string {
  const safeComment = prompt.replace(/[\r\n]+/g, ' ').slice(0, 72);
  if (language === 'python') {
    const header = `# [AI Agent · ${board.toUpperCase()}] ${safeComment}\n`;
    if (currentCode.includes('while True:')) {
      return header + currentCode;
    }
    if (board === 'microbit') {
      return `${header}from microbit import *\n\nwhile True:\n    display.show(Image.HEART)\n    sleep(500)\n    display.clear()\n    sleep(500)\n`;
    }
    const pyLedPin = board === 'xiao-esp32' ? 21 : 2;
    return `${header}import time\nfrom machine import Pin\n\n# TRY THIS NEXT:\n# 1. Watch the onboard light blink. 2. Open Serial Monitor to see your board talk.\nled = Pin(${pyLedPin}, Pin.OUT)\n\nwhile True:\n    led.value(1)\n    time.sleep_ms(500)\n    led.value(0)\n    time.sleep_ms(500)\n`;
  }

  const header = `// [AI Agent · ${board.toUpperCase()}] ${safeComment}\n`;
  if (currentCode.trim().length > 0) {
    return header + currentCode;
  }
  const ledPin = board === 'nano' || board === 'uno' ? 13 : board === 'xiao-esp32' ? 21 : 2;
  return `${header}#include <Arduino.h>\n\n// What this does: the little onboard light blinks on and off, like a heartbeat.\n// TRY THIS NEXT:\n// 1. Watch the light blink. 2. Open the Serial Monitor below to see words from your board.\n// 3. Change the numbers 500 to 100 and send it again — what changed?\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(${ledPin}, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(${ledPin}, HIGH);\n  delay(500);\n  digitalWrite(${ledPin}, LOW);\n  delay(500);\n}\n`;
}

export async function requestAiCodePatch(params: {
  config: AiAgentConfig;
  prompt: string;
  currentCode: string;
  board: TargetBoard;
  language: CodeLanguage;
  dryRun: boolean;
}): Promise<string> {
  const { config, prompt, currentCode, board, language, dryRun } = params;
  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt) {
    throw new Error('Enter a prompt describing what to generate or change.');
  }

  if (dryRun) {
    await new Promise((r) => setTimeout(r, 350));
    return simulateOfflineAgentPatch(trimmedPrompt, currentCode, board, language);
  }

  const preset = AI_PROVIDER_PRESETS[config.provider];
  const endpoint = resolveEndpoint(
    config.baseUrl || preset.defaultBaseUrl,
    config.provider
  );

  if (!config.apiKey.trim()) {
    throw new Error(
      `API key is required for ${preset.label}. Paste your own key or enable Mock CLI / Dry-Run in Settings.`
    );
  }

  const systemPrompt = buildSystemPrompt(board, language);
  const userMessage = `Current code:\n\`\`\`\n${currentCode}\n\`\`\`\n\nRequest: ${trimmedPrompt}`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    if (config.provider === 'anthropic') {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.apiKey.trim(),
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: config.model.trim() || preset.defaultModel,
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: 'user', content: userMessage }],
        }),
      });

      if (!res.ok) {
        throw formatHttpError(res.status, await res.text(), preset.label);
      }
      const data = (await res.json()) as {
        content?: Array<{ type: string; text?: string }>;
      };
      const text = data.content?.find((c) => c.type === 'text')?.text;
      if (!text) throw new Error('Anthropic response did not contain text.');
      return stripCodeFences(text);
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey.trim()}`,
    };
    if (config.provider === 'openrouter') {
      headers['X-Title'] = 'ProtoFlash IDE';
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers,
      body: JSON.stringify({
        model: config.model.trim() || preset.defaultModel,
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      }),
    });

    if (!res.ok) {
      throw formatHttpError(res.status, await res.text(), preset.label);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      code?: string;
    };
    const text = data.choices?.[0]?.message?.content ?? data.code;
    if (!text) throw new Error(`${preset.label} response did not contain generated code.`);
    return stripCodeFences(text);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        `${preset.label} request timed out after ${REQUEST_TIMEOUT_MS / 1000}s. Check network or base URL.`
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before.split('\n');
  const b = after.split('\n');
  const m = a.length;
  const n = b.length;

  if (m * n > 250000) {
    return [
      ...a.map((text): DiffLine => ({ type: 'remove', text })),
      ...b.map((text): DiffLine => ({ type: 'add', text })),
    ];
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? 1 + dp[i + 1][j + 1]
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const diff: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      diff.push({ type: 'context', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({ type: 'remove', text: a[i] });
      i++;
    } else {
      diff.push({ type: 'add', text: b[j] });
      j++;
    }
  }
  while (i < m) diff.push({ type: 'remove', text: a[i++] });
  while (j < n) diff.push({ type: 'add', text: b[j++] });
  return diff;
}
