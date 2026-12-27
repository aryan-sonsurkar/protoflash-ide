import type { AiAgentConfig, TargetBoard } from '../types/ide';
import { AI_PROVIDER_PRESETS } from './aiAgentBridge';

type BlockNode = {
  type: string;
  id?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlockNode; shadow?: BlockNode }>;
  next?: { block: BlockNode };
};

export interface NlToBlocksResult {
  workspaceState: Record<string, unknown>;
  summary: string;
  blockCount: number;
  matched: boolean;
}

let uidCounter = 1;
function nextId(prefix = 'nl'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function chainBlocks(blocks: BlockNode[]): BlockNode | undefined {
  if (blocks.length === 0) return undefined;
  const cloned = blocks.map((b) => ({ ...b, id: b.id || nextId(b.type) }));
  for (let i = 0; i < cloned.length - 1; i++) {
    cloned[i].next = { block: cloned[i + 1] };
  }
  return cloned[0];
}

function numShadow(val: number): { shadow: BlockNode } {
  return { shadow: { type: 'math_number', id: nextId('num'), fields: { NUM: val } } };
}

function textShadow(val: string): { shadow: BlockNode } {
  return { shadow: { type: 'text', id: nextId('txt'), fields: { TEXT: val } } };
}

function makeLedBlock(board: TargetBoard, state: 'HIGH' | 'LOW'): BlockNode {
  if (board === 'uno' || board === 'nano') {
    return { type: 'nano_led', fields: { PIN: '13', STATE: state } };
  }
  if (board === 'microbit') {
    return {
      type: 'microbit_show_icon',
      fields: { ICON: state === 'HIGH' ? 'HAPPY' : 'HEART' },
    };
  }
  const pin = board === 'xiao-esp32' ? '21' : '2';
  return { type: 'esp32_actuator_led', fields: { PIN: pin, STATE: state } };
}

function makeDelayBlock(ms: number): BlockNode {
  return {
    type: 'esp32_delay_ms',
    inputs: { MS: numShadow(ms) },
  };
}

function makeBuzzerBlock(board: TargetBoard, on: boolean): BlockNode {
  if (board === 'uno' || board === 'nano') {
    return { type: 'nano_buzzer', fields: { PIN: '8', MODE: on ? 'BEEP' : 'OFF' } };
  }
  if (board === 'esp32') {
    return { type: 'esp32_onboard_buzzer', fields: { STATE: on ? 'HIGH' : 'LOW' } };
  }
  return {
    type: 'pb_play_tone',
    inputs: { FREQ: numShadow(440), SECS: numShadow(0.4) },
  };
}

function makeRelayBlock(board: TargetBoard, on: boolean): BlockNode {
  if (board === 'uno' || board === 'nano') {
    return { type: 'nano_relay', fields: { PIN: '7', STATE: on ? 'HIGH' : 'LOW' } };
  }
  if (board === 'esp32') {
    return { type: 'esp32_onboard_relay', fields: { STATE: on ? 'HIGH' : 'LOW' } };
  }
  return { type: 'esp32_external_relay', fields: { PIN: '2', STATE: on ? 'HIGH' : 'LOW' } };
}

function makePrintBlock(message: string): BlockNode {
  return {
    type: 'esp32_serial_print',
    fields: { NEWLINE: 'PRINTLN' },
    inputs: { VALUE: textShadow(message) },
  };
}

function makePrintExprBlock(exprBlock: BlockNode): BlockNode {
  return {
    type: 'esp32_serial_print',
    fields: { NEWLINE: 'PRINTLN' },
    inputs: { VALUE: { block: { ...exprBlock, id: nextId(exprBlock.type) } } },
  };
}

function parseSingleClause(clause: string, board: TargetBoard): BlockNode[] {
  const q = clause.toLowerCase().trim();
  if (!q) return [];

  // Project presets for kids ("smart street light", "intruder alarm", "party mode", "plant watering")
  if (q.includes('street light') || q.includes('night light') || q.includes('dark')) {
    const ldr: BlockNode =
      board === 'uno' || board === 'nano'
        ? { type: 'nano_ldr', fields: { PIN: 'A0' } }
        : { type: 'esp32_sensor_ldr', fields: { PIN: '34' } };
    return [makePrintExprBlock(ldr), makeLedBlock(board, 'HIGH'), makeDelayBlock(500)];
  }

  if (q.includes('party') || q.includes('disco') || q.includes('rainbow')) {
    if (board === 'esp32' || board === 'xiao-esp32') {
      return [
        {
          type: 'esp32_actuator_rgb_led',
          fields: { R_PIN: '25', G_PIN: '26', B_PIN: '27' },
          inputs: { R_VAL: numShadow(255), G_VAL: numShadow(0), B_VAL: numShadow(120) },
        },
        makeDelayBlock(300),
        {
          type: 'esp32_actuator_rgb_led',
          fields: { R_PIN: '25', G_PIN: '26', B_PIN: '27' },
          inputs: { R_VAL: numShadow(0), G_VAL: numShadow(255), B_VAL: numShadow(200) },
        },
        makeDelayBlock(300),
      ];
    }
    return [makeLedBlock(board, 'HIGH'), makeDelayBlock(200), makeLedBlock(board, 'LOW'), makeDelayBlock(200)];
  }

  if (q.includes('alarm') || q.includes('siren') || q.includes('intruder')) {
    return [
      makeLedBlock(board, 'HIGH'),
      makeBuzzerBlock(board, true),
      makeDelayBlock(400),
      makeLedBlock(board, 'LOW'),
      makeBuzzerBlock(board, false),
      makeDelayBlock(300),
    ];
  }

  if (q.includes('water') || q.includes('plant') || q.includes('soil') || q.includes('moisture')) {
    const soil: BlockNode =
      board === 'uno' || board === 'nano'
        ? { type: 'nano_soil', fields: { PIN: 'A0' } }
        : { type: 'esp32_sensor_soil', fields: { PIN: '34' } };
    return [makePrintExprBlock(soil), makeRelayBlock(board, true), makeDelayBlock(500)];
  }

  // Blink / repeat N times
  const blinkMatch = q.match(/blink.*?(?:(\d+)\s*times?)?/);
  if (q.includes('blink') || q.includes('flash')) {
    const times = blinkMatch && blinkMatch[1] ? Math.min(20, Math.max(1, Number(blinkMatch[1]))) : null;
    const blinkSeq: BlockNode[] = [
      makeLedBlock(board, 'HIGH'),
      makeDelayBlock(500),
      makeLedBlock(board, 'LOW'),
      makeDelayBlock(500),
    ];
    if (times) {
      const firstInLoop = chainBlocks(blinkSeq);
      return [
        {
          type: 'controls_repeat_ext',
          inputs: {
            TIMES: numShadow(times),
            ...(firstInLoop ? { DO: { block: firstInLoop } } : {}),
          },
        },
      ];
    }
    return blinkSeq;
  }

  // micro:bit icons
  if (q.includes('heart') || q.includes('happy') || q.includes('smile')) {
    if (board === 'microbit') {
      const icon = q.includes('happy') || q.includes('smile') ? 'HAPPY' : 'HEART';
      return [{ type: 'microbit_show_icon', fields: { ICON: icon } }];
    }
    return [makePrintBlock(q.includes('heart') ? 'Heart!' : 'Happy!')];
  }

  // Sensors
  if (q.includes('ultrasonic') || q.includes('distance')) {
    const us: BlockNode =
      board === 'uno' || board === 'nano'
        ? { type: 'nano_ultrasonic', fields: { TRIG: '9', ECHO: '10' } }
        : { type: 'esp32_sensor_ultrasonic', fields: { TRIG: '5', ECHO: '18' } };
    return [makePrintExprBlock(us), makeDelayBlock(300)];
  }

  if (q.includes('temp') || q.includes('humidity') || q.includes('dht') || q.includes('weather')) {
    if (board === 'microbit') {
      return [makePrintExprBlock({ type: 'microbit_temperature' }), makeDelayBlock(500)];
    }
    return [
      makePrintExprBlock({ type: 'esp32_sensor_dht22', fields: { PIN: '4', METRIC: 'TEMP' } }),
      makeDelayBlock(500),
    ];
  }

  if (q.includes('motion') || q.includes('pir')) {
    return [makePrintExprBlock({ type: 'esp32_sensor_pir', fields: { PIN: '13' } }), makeDelayBlock(300)];
  }

  if (q.includes('light') && (q.includes('read') || q.includes('sensor') || q.includes('ldr'))) {
    if (board === 'microbit') {
      return [makePrintExprBlock({ type: 'microbit_light_level' }), makeDelayBlock(300)];
    }
    const ldr: BlockNode =
      board === 'uno' || board === 'nano'
        ? { type: 'nano_ldr', fields: { PIN: 'A0' } }
        : { type: 'esp32_sensor_ldr', fields: { PIN: '34' } };
    return [makePrintExprBlock(ldr), makeDelayBlock(300)];
  }

  if (q.includes('gas') || q.includes('smoke') || q.includes('air')) {
    return [makePrintExprBlock({ type: 'esp32_sensor_mq2', fields: { PIN: '34' } }), makeDelayBlock(400)];
  }

  if (q.includes('rain')) {
    return [makePrintExprBlock({ type: 'esp32_sensor_rain', fields: { PIN: '34' } }), makeDelayBlock(400)];
  }

  if (q.includes('flame') || q.includes('fire')) {
    return [makePrintExprBlock({ type: 'esp32_sensor_ir_flame', fields: { PIN: '14' } }), makeDelayBlock(400)];
  }

  // Actuators
  if (q.includes('servo') || q.includes('motor') || q.includes('gate')) {
    const angleMatch = q.match(/(\d+)\s*(?:deg|degree|degrees)?/);
    const angle = angleMatch ? Math.min(180, Math.max(0, Number(angleMatch[1]))) : 90;
    if (board === 'uno' || board === 'nano') {
      return [{ type: 'nano_servo', fields: { PIN: '9' }, inputs: { ANGLE: numShadow(angle) } }];
    }
    return [{ type: 'esp32_actuator_servo', fields: { PIN: '13' }, inputs: { ANGLE: numShadow(angle) } }];
  }

  if (q.includes('relay') || q.includes('pump') || q.includes('fan')) {
    const off = q.includes('off') || q.includes('stop');
    return [makeRelayBlock(board, !off)];
  }

  if (q.includes('oled') || q.includes('screen')) {
    return [
      { type: 'esp32_oled_init' },
      { type: 'esp32_oled_clear' },
      {
        type: 'esp32_oled_print_line',
        fields: { LINE: '1' },
        inputs: { LABEL: textShadow('Msg:'), VALUE: textShadow('Hello!') },
      },
      { type: 'esp32_oled_display' },
    ];
  }

  if (q.includes('led') || q.includes('light') || q.includes('lamp')) {
    const off = q.includes('off') || q.includes('stop');
    return [makeLedBlock(board, off ? 'LOW' : 'HIGH')];
  }

  if (q.includes('beep') || q.includes('buzzer') || q.includes('sound') || q.includes('tone')) {
    const off = q.includes('off') || q.includes('stop');
    if (off) return [makeBuzzerBlock(board, false)];
    return [makeBuzzerBlock(board, true), makeDelayBlock(400), makeBuzzerBlock(board, false)];
  }

  if (q.includes('wait') || q.includes('delay') || q.includes('pause') || q.includes('sleep')) {
    const secMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)/);
    const msMatch = q.match(/(\d+)\s*ms/);
    const ms = msMatch ? Number(msMatch[1]) : secMatch ? Math.round(Number(secMatch[1]) * 1000) : 1000;
    return [makeDelayBlock(ms)];
  }

  if (q.includes('print') || q.includes('say') || q.includes('scroll') || q.includes('hello') || q.includes('show')) {
    const quoted = clause.match(/["']([^"']+)["']/);
    const msg = quoted
      ? quoted[1]
      : clause
          .replace(/^(print|say|scroll|show)\s+/i, '')
          .trim() || 'Hello!';
    if (board === 'microbit') {
      return [{ type: 'microbit_show_text', inputs: { TEXT: textShadow(msg) } }];
    }
    return [makePrintBlock(msg)];
  }

  return [];
}

function wrapInRoot(loopBlocks: BlockNode[]): Record<string, unknown> {
  const setupChain = chainBlocks([{ type: 'esp32_serial_begin' }]);
  const loopChain = chainBlocks(loopBlocks);

  const rootBlock: BlockNode = {
    type: 'esp32_program',
    id: 'prog_root',
    fields: {},
    inputs: {
      ...(setupChain ? { SETUP: { block: setupChain } } : {}),
      ...(loopChain ? { LOOP: { block: loopChain } } : {}),
    },
  };

  return {
    blocks: {
      languageVersion: 0,
      blocks: [{ ...rootBlock, x: 36, y: 28 }],
    },
  };
}

/**
 * Converts a plain-English sentence from a 5th-grade student into real
 * Blockly JSON blocks tailored for the active board.
 */
export function convertPlainEnglishToBlocks(
  prompt: string,
  board: TargetBoard
): NlToBlocksResult {
  const cleaned = prompt.trim();
  const clauses = cleaned
    .split(/\s*(?:,|then|and then|and|\n)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const loopBlocks: BlockNode[] = [];
  for (const clause of clauses) {
    loopBlocks.push(...parseSingleClause(clause, board));
  }

  if (loopBlocks.length === 0) {
    // Unknown command fallback: print their idea + blink LED so they have a working starter stack
    const fallbackBlocks = [
      makePrintBlock(cleaned.slice(0, 48) || 'Hello ProtoFlash!'),
      makeLedBlock(board, 'HIGH'),
      makeDelayBlock(500),
      makeLedBlock(board, 'LOW'),
      makeDelayBlock(500),
    ];
    return {
      workspaceState: wrapInRoot(fallbackBlocks),
      summary: `Created a starter stack for "${cleaned.slice(0, 28)}". Try mentioning LED, buzzer, servo, sensor, or wait!`,
      blockCount: fallbackBlocks.length,
      matched: false,
    };
  }

  return {
    workspaceState: wrapInRoot(loopBlocks),
    summary: `Built ${loopBlocks.length} block${loopBlocks.length === 1 ? '' : 's'} for ${board.toUpperCase()}!`,
    blockCount: loopBlocks.length,
    matched: true,
  };
}

interface AiActionStep {
  action: 'led' | 'delay' | 'buzzer' | 'print' | 'relay' | 'servo' | 'icon';
  state?: 'HIGH' | 'LOW';
  ms?: number;
  text?: string;
  angle?: number;
  icon?: 'HEART' | 'HAPPY';
}

/**
 * For unknown commands when an AI API key is configured, asks the AI to
 * translate the student's idea into structured block steps, then builds real Blockly blocks.
 */
export async function convertPlainEnglishWithAiFallback(params: {
  prompt: string;
  board: TargetBoard;
  aiConfig: AiAgentConfig;
  dryRun: boolean;
}): Promise<NlToBlocksResult> {
  const { prompt, board, aiConfig } = params;
  const offline = convertPlainEnglishToBlocks(prompt, board);
  if (offline.matched || !aiConfig.apiKey.trim()) {
    return offline;
  }

  try {
    const baseUrl = (aiConfig.baseUrl || AI_PROVIDER_PRESETS[aiConfig.provider].defaultBaseUrl).replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiConfig.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: aiConfig.model || AI_PROVIDER_PRESETS[aiConfig.provider].defaultModel,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content:
              'Convert the user robotics request into a JSON array of simple steps. Allowed steps: {"action":"led","state":"HIGH"|"LOW"}, {"action":"delay","ms":500}, {"action":"buzzer","state":"HIGH"|"LOW"}, {"action":"print","text":"..."}, {"action":"relay","state":"HIGH"|"LOW"}, {"action":"servo","angle":90}, {"action":"icon","icon":"HEART"|"HAPPY"}. Return ONLY raw JSON array.',
          },
          { role: 'user', content: `Board: ${board}. Request: ${prompt}` },
        ],
      }),
    });
    if (!res.ok) return offline;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const raw = data.choices?.[0]?.message?.content || '';
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return offline;
    const steps = JSON.parse(jsonMatch[0]) as AiActionStep[];
    const blocks: BlockNode[] = [];
    for (const s of steps.slice(0, 12)) {
      if (s.action === 'led') blocks.push(makeLedBlock(board, s.state === 'LOW' ? 'LOW' : 'HIGH'));
      else if (s.action === 'delay') blocks.push(makeDelayBlock(Math.min(5000, Math.max(50, Number(s.ms) || 500))));
      else if (s.action === 'buzzer') blocks.push(makeBuzzerBlock(board, s.state !== 'LOW'));
      else if (s.action === 'print') blocks.push(makePrintBlock(String(s.text || 'Hello!')));
      else if (s.action === 'relay') blocks.push(makeRelayBlock(board, s.state !== 'LOW'));
      else if (s.action === 'servo') {
        const ang = Math.min(180, Math.max(0, Number(s.angle) || 90));
        blocks.push(
          board === 'uno' || board === 'nano'
            ? { type: 'nano_servo', fields: { PIN: '9' }, inputs: { ANGLE: numShadow(ang) } }
            : { type: 'esp32_actuator_servo', fields: { PIN: '13' }, inputs: { ANGLE: numShadow(ang) } }
        );
      } else if (s.action === 'icon' && board === 'microbit') {
        blocks.push({ type: 'microbit_show_icon', fields: { ICON: s.icon === 'HAPPY' ? 'HAPPY' : 'HEART' } });
      }
    }
    if (blocks.length > 0) {
      return {
        workspaceState: wrapInRoot(blocks),
        summary: `Milo AI built ${blocks.length} blocks for "${prompt.slice(0, 30)}"!`,
        blockCount: blocks.length,
        matched: true,
      };
    }
  } catch {
    // Fall back gracefully to offline result
  }
  return offline;
}
