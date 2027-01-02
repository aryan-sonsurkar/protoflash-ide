import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';
import type {
  BoardProfile,
  CliLogEvent,
  CliRunResult,
  CliStatus,
  FlashStatus,
  OtaConfig,
  ProjectFile,
  SerialDataEvent,
  SerialPortInfo,
  TargetBoardConfig,
} from '../types/ide';

export const TARGET_BOARDS: TargetBoardConfig[] = [
  {
    id: 'esp32',
    name: 'ESP32',
    shortName: 'ESP32',
    fqbn: 'esp32:esp32:esp32',
    description: 'ESP32 DevKit — classic Wi-Fi & BLE board (blocks & Python/C++)',
    defaultBaud: 115200,
    supportedLanguages: ['cpp', 'python'],
    defaultLanguage: 'cpp',
    otaCapable: true,
    defaultLedPin: '2',
    pinoutNote: 'ESP32: onboard LED on GPIO2, USB via CP2102/CH340.',
  },
  {
    id: 'esp32s3',
    name: 'ESP32-S3',
    shortName: 'ESP32-S3',
    fqbn: 'esp32:esp32:esp32s3',
    description: 'ESP32-S3 Dev Module — AI vector instructions, native USB & TinyML',
    defaultBaud: 115200,
    supportedLanguages: ['cpp', 'python'],
    defaultLanguage: 'cpp',
    otaCapable: true,
    defaultLedPin: '48',
    pinoutNote: 'ESP32-S3: native USB-OTG, RGB/LED on GPIO48, TinyML ready.',
  },
  {
    id: 'xiao-esp32',
    name: 'XIAO ESP32 Board (tiny)',
    shortName: 'XIAO ESP32',
    fqbn: 'esp32:esp32:XIAO_ESP32S3',
    description:
      'XIAO ESP32 Board — a tiny ESP32 board with Wi-Fi. Its little light is on pin 21.',
    defaultBaud: 115200,
    supportedLanguages: ['cpp', 'python'],
    defaultLanguage: 'cpp',
    otaCapable: true,
    defaultLedPin: '21',
    pinoutNote:
      'XIAO ESP32S3: LED_BUILTIN=GPIO21, analog A0–A5 = GPIO1–6, I2C D4/D5 = GPIO5/6, UART D6/D7 = GPIO43/44. Native USB (no CP210x): port appears as USB Serial/JTAG.',
  },
  {
    id: 'uno',
    name: 'Arduino',
    shortName: 'Arduino',
    fqbn: 'arduino:avr:uno',
    description: 'Arduino Uno ATmega328P (C/C++ via arduino:avr)',
    defaultBaud: 115200,
    supportedLanguages: ['cpp'],
    defaultLanguage: 'cpp',
  },
  {
    id: 'nano',
    name: 'Arduino Nano',
    shortName: 'Nano',
    fqbn: 'arduino:avr:nano',
    description: 'Arduino Nano ATmega328P (C/C++ via arduino:avr)',
    defaultBaud: 115200,
    supportedLanguages: ['cpp'],
    defaultLanguage: 'cpp',
  },
  {
    id: 'microbit',
    name: 'BBC micro:bit',
    shortName: 'micro:bit',
    fqbn: 'microbit:nrf51:microbit',
    description: 'BBC micro:bit v1/v2 (MicroPython & CODAL C++)',
    defaultBaud: 115200,
    supportedLanguages: ['python', 'cpp'],
    defaultLanguage: 'python',
  },
];

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

const FALLBACK_BOARDS: BoardProfile[] = [
  {
    id: 'iot-funda-esp32',
    name: 'IOT-FUNDA ESP32',
    fqbn: 'esp32:esp32:esp32',
    description: 'IOT-FUNDA modular ESP32 student board (CP2102/CH340 USB)',
    defaultBaud: 115200,
  },
  {
    id: 'esp32-devkit-v1',
    name: 'ESP32 Dev Module',
    fqbn: 'esp32:esp32:esp32',
    description: 'Standard ESP32-WROOM-32 DevKit',
    defaultBaud: 115200,
  },
  {
    id: 'esp32-s3-devkit',
    name: 'ESP32-S3 Dev Module',
    fqbn: 'esp32:esp32:esp32s3',
    description: 'ESP32-S3 USB-OTG / Dual-Core',
    defaultBaud: 115200,
  },
  {
    id: 'seeed-xiao-esp32s3',
    name: 'Seeed XIAO ESP32S3',
    fqbn: 'esp32:esp32:XIAO_ESP32S3',
    description: 'Seeed Studio XIAO ESP32S3 (native USB-C, Wi-Fi/BLE, LED on GPIO21)',
    defaultBaud: 115200,
  },
  {
    id: 'esp32-c3-devkit',
    name: 'ESP32-C3 Dev Module',
    fqbn: 'esp32:esp32:esp32c3',
    description: 'ESP32-C3 RISC-V Single-Core',
    defaultBaud: 115200,
  },
];

const MOCK_PORTS: SerialPortInfo[] = [
  {
    portName: 'COM3 (Mock IOT-FUNDA)',
    portType: 'USB',
    manufacturer: 'Silicon Labs (Simulated)',
    product: 'CP2102 USB to UART Bridge',
    vid: 0x10c4,
    pid: 0xea60,
    isEsp32Likely: true,
  },
];

export async function fetchBoardProfiles(): Promise<BoardProfile[]> {
  if (!isTauriRuntime()) return FALLBACK_BOARDS;
  return invoke<BoardProfile[]>('get_board_profiles');
}

export async function fetchSerialPorts(dryRun: boolean): Promise<SerialPortInfo[]> {
  if (dryRun) {
    return MOCK_PORTS;
  }
  if (!isTauriRuntime()) {
    return [];
  }
  return invoke<SerialPortInfo[]>('list_serial_ports');
}

export async function checkArduinoCli(customPath?: string): Promise<CliStatus> {
  if (!isTauriRuntime()) {
    return {
      available: false,
      resolvedPath: null,
      version: null,
      error: 'Running in browser preview; enable Dry-Run / Mock CLI or launch Tauri desktop app.',
    };
  }
  return invoke<CliStatus>('check_cli_status', {
    customPath: customPath?.trim() ? customPath.trim() : null,
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runCompile(
  code: string,
  fqbn: string,
  dryRun: boolean,
  customCliPath: string | undefined,
  onMockLog: (ev: CliLogEvent) => void,
  onMockStatus: (status: FlashStatus) => void
): Promise<CliRunResult> {
  if (dryRun || !isTauriRuntime()) {
    onMockStatus('Compiling');
    onMockLog({
      stream: 'system',
      line: `[DRY-RUN] $ arduino-cli compile --fqbn ${fqbn} ./protoflash_sketch`,
    });
    await sleep(320);
    onMockLog({ stream: 'stdout', line: 'Detecting libraries used...' });
    await sleep(250);
    onMockLog({ stream: 'stdout', line: 'Generating function prototypes...' });
    await sleep(280);
    onMockLog({
      stream: 'stdout',
      line: `Sketch uses 274512 bytes (20%) of program storage space. Maximum is 1310720 bytes.`,
    });
    onMockLog({
      stream: 'stdout',
      line: `Global variables use 21104 bytes (6%) of dynamic memory, leaving 306576 bytes for local variables.`,
    });
    onMockLog({ stream: 'system', line: '[DRY-RUN] Compilation succeeded.' });
    onMockStatus('Success');
    return {
      success: true,
      exitCode: 0,
      buildDir: '(dry-run)/protoflash-builds',
      message: 'Dry-run compilation succeeded.',
    };
  }

  return invoke<CliRunResult>('compile_sketch', {
    code,
    fqbn,
    customCliPath: customCliPath?.trim() ? customCliPath.trim() : null,
  });
}

export async function runUpload(
  code: string,
  fqbn: string,
  port: string,
  dryRun: boolean,
  customCliPath: string | undefined,
  onMockLog: (ev: CliLogEvent) => void,
  onMockStatus: (status: FlashStatus) => void
): Promise<CliRunResult> {
  if (dryRun || !isTauriRuntime()) {
    if (!port) {
      onMockLog({ stream: 'stderr', line: '[DRY-RUN] Error: No serial port selected.' });
      onMockStatus('Error');
      return {
        success: false,
        exitCode: 1,
        buildDir: '(dry-run)/protoflash-builds',
        message: 'No serial port selected.',
      };
    }

    onMockStatus('Compiling');
    onMockLog({
      stream: 'system',
      line: `[DRY-RUN] Step 1/2: Compiling for ${fqbn}...`,
    });
    await sleep(450);
    onMockLog({
      stream: 'stdout',
      line: 'Sketch uses 274512 bytes (20%) of program storage space.',
    });

    onMockStatus('Uploading');
    onMockLog({
      stream: 'system',
      line: `[DRY-RUN] Step 2/2: $ arduino-cli upload -p ${port} --fqbn ${fqbn}`,
    });
    await sleep(300);
    onMockLog({ stream: 'stdout', line: `esptool.py v4.6 — Serial port ${port}` });
    await sleep(250);
    onMockLog({ stream: 'stdout', line: 'Connecting.... Chip is ESP32-D0WD-V3 (revision v3.1)' });
    await sleep(250);
    onMockLog({ stream: 'stdout', line: 'Writing at 0x00010000... (100%)' });
    await sleep(200);
    onMockLog({ stream: 'stdout', line: 'Hard resetting via RTS pin...' });
    onMockLog({ stream: 'system', line: `[DRY-RUN] Flash complete on ${port}.` });
    onMockStatus('Success');

    return {
      success: true,
      exitCode: 0,
      buildDir: '(dry-run)/protoflash-builds',
      message: `Dry-run upload succeeded on ${port}.`,
    };
  }

  return invoke<CliRunResult>('upload_sketch', {
    code,
    fqbn,
    port,
    customCliPath: customCliPath?.trim() ? customCliPath.trim() : null,
  });
}

let mockSerialTimer: number | null = null;

export async function connectSerialMonitor(
  port: string,
  baudRate: number,
  dryRun: boolean,
  onMockData: (ev: SerialDataEvent) => void
): Promise<void> {
  if (dryRun || !isTauriRuntime()) {
    if (mockSerialTimer !== null) window.clearInterval(mockSerialTimer);
    onMockData({
      port,
      data: `[DRY-RUN] Connected to ${port} @ ${baudRate} baud\n`,
    });
    let tick = 0;
    mockSerialTimer = window.setInterval(() => {
      tick += 1;
      const simulatedAdc = Math.round(1800 + Math.sin(tick * 0.6) * 900);
      onMockData({
        port,
        data: `[IOT-FUNDA ESP32] sample=${tick} adc=${simulatedAdc}\n`,
      });
    }, 1200);
    return;
  }

  try {
    await invoke('open_serial_monitor', { port, baudRate });
  } catch (err) {
    // Keep backend exclusive-port handling intact; just explain busy ports.
    throw new Error(formatSerialConnectError(err, port));
  }
}

export async function disconnectSerialMonitor(dryRun: boolean): Promise<void> {
  if (mockSerialTimer !== null) {
    window.clearInterval(mockSerialTimer);
    mockSerialTimer = null;
  }
  if (dryRun || !isTauriRuntime()) return;
  await invoke('close_serial_monitor');
}

export async function sendSerialMonitorLine(
  line: string,
  dryRun: boolean,
  port: string,
  onMockData: (ev: SerialDataEvent) => void
): Promise<void> {
  if (dryRun || !isTauriRuntime()) {
    onMockData({ port, data: `> ${line}\n[DRY-RUN] Echo: ${line}\n` });
    return;
  }
  await invoke('send_serial_line', { line });
}

/**
 * Human-friendly message when a serial port cannot be opened because it is
 * busy (held by the flashing step, another app, or a previous monitor
 * session). Exclusive-port handling in the Rust backend is unchanged — this
 * only explains the failure clearly in the Serial Monitor pane.
 */
export function formatSerialConnectError(err: unknown, port: string): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  const looksBusy =
    lower.includes('access') ||
    lower.includes('denied') ||
    lower.includes('busy') ||
    lower.includes('already') ||
    lower.includes('in use') ||
    lower.includes('could not open') ||
    lower.includes('failed to open') ||
    lower.includes('os error 5') ||
    lower.includes('os error 32') ||
    lower.includes('os error 33');
  if (looksBusy && port) {
    return `Port ${port} is busy — it is already open by another app, the Flash step, or an earlier Serial Monitor session. Close that app (or click Disconnect) and try Connect again. (${raw})`;
  }
  return raw;
}

// Idempotent subscription guard (module-level singleton).
//
// React StrictMode double-mounts effects in dev, and `listen()` is async:
// if an effect mounts -> unmounts -> remounts before the first `listen()`
// promise resolves, the cleanup closure may run before `unlisten` is ever
// assigned, leaking a duplicate listener set. Every serial/console chunk
// then arrived twice (interleaved duplication in the Serial Monitor).
//
// Guard: there is only ever ONE active subscription. Subscribing again
// tears the previous set down first, and the returned unlisten only tears
// down if it is still the current subscription.
let activeCliSubscription: { teardown: () => void } | null = null;

export async function subscribeCliEvents(
  onLog: (ev: CliLogEvent) => void,
  onStatus: (status: FlashStatus) => void,
  onSerial: (ev: SerialDataEvent) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) {
    return () => {};
  }

  // Tear down any previous subscription (e.g. StrictMode remount race).
  activeCliSubscription?.teardown();
  activeCliSubscription = null;

  const unlistenLog = await listen<CliLogEvent>('cli-log', (e) => onLog(e.payload));
  const unlistenStatus = await listen<FlashStatus>('cli-status', (e) => onStatus(e.payload));
  const unlistenSerial = await listen<SerialDataEvent>('serial-data', (e) => onSerial(e.payload));

  let tornDown = false;
  const entry = {
    teardown: () => {
      if (tornDown) return;
      tornDown = true;
      unlistenLog();
      unlistenStatus();
      unlistenSerial();
      if (activeCliSubscription === entry) activeCliSubscription = null;
    },
  };
  activeCliSubscription = entry;

  return () => entry.teardown();
}

export async function saveProjectToDisk(project: ProjectFile): Promise<string | null> {
  const json = JSON.stringify(project, null, 2);
  const defaultName = `${project.metadata.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'sketch'}.protoflash.json`;

  if (isTauriRuntime()) {
    const filePath = await save({
      defaultPath: defaultName,
      filters: [{ name: 'ProtoFlash Project', extensions: ['json', 'protoflash.json'] }],
    });
    if (!filePath) return null;
    await writeTextFile(filePath, json);
    return filePath;
  }

  // Browser fallback download
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultName;
  a.click();
  URL.revokeObjectURL(url);
  return defaultName;
}

export async function openProjectFromDisk(): Promise<{ path: string; project: ProjectFile } | null> {
  if (isTauriRuntime()) {
    const selected = await open({
      multiple: false,
      filters: [{ name: 'ProtoFlash Project', extensions: ['json'] }],
    });
    if (!selected || Array.isArray(selected)) return null;
    const raw = await readTextFile(selected);
    const parsed = JSON.parse(raw) as ProjectFile;
    return { path: selected, project: parsed };
  }

  // Browser fallback file picker
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.protoflash.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const raw = await file.text();
      try {
        const parsed = JSON.parse(raw) as ProjectFile;
        resolve({ path: file.name, project: parsed });
      } catch {
        resolve(null);
      }
    };
    input.click();
  });
}

export async function computeSha256Hex(payload: string): Promise<string> {
  const bytes = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function runRemoteOtaFlash(params: {
  code: string;
  fqbn: string;
  ota: OtaConfig;
  dryRun: boolean;
  onLog: (ev: CliLogEvent) => void;
  onStatus: (status: FlashStatus) => void;
}): Promise<CliRunResult> {
  const { code, fqbn, ota, dryRun, onLog, onStatus } = params;
  const endpoint = ota.endpoint.trim().replace(/\/+$/, '');
  const deviceId = ota.deviceId.trim();
  const authToken = ota.authToken.trim();

  if (!endpoint.startsWith('https://')) {
    const msg = 'Remote OTA requires an https:// TLS broker/relay endpoint.';
    onLog({ stream: 'stderr', line: `[OTA] Error: ${msg}` });
    onStatus('Error');
    return { success: false, exitCode: 1, buildDir: '', message: msg };
  }
  if (!deviceId) {
    const msg = 'Remote OTA requires a target Device ID.';
    onLog({ stream: 'stderr', line: `[OTA] Error: ${msg}` });
    onStatus('Error');
    return { success: false, exitCode: 1, buildDir: '', message: msg };
  }
  if (!authToken && !dryRun) {
    const msg = 'Remote OTA requires an authentication token.';
    onLog({ stream: 'stderr', line: `[OTA] Error: ${msg}` });
    onStatus('Error');
    return { success: false, exitCode: 1, buildDir: '', message: msg };
  }

  onStatus('Uploading');
  onLog({ stream: 'system', line: `[Stage: Checksum] Computing SHA-256 firmware digest...` });
  const sha256 = await computeSha256Hex(code);
  onLog({
    stream: 'stdout',
    line: `SHA-256: ${sha256}${ota.verifySha256 ? ' (signed verification enabled)' : ''}`,
  });

  if (dryRun) {
    onLog({
      stream: 'system',
      line: `[Stage: Remote Upload] [DRY-RUN] Pushing ${code.length} bytes to ${endpoint}/devices/${deviceId}/ota...`,
    });
    await sleep(420);
    onLog({ stream: 'stdout', line: `[OTA] Broker accepted payload for ${fqbn} (202 Accepted).` });
    onLog({
      stream: 'system',
      line: `[Stage: Verify Boot] Polling device ${deviceId} health check...`,
    });
    await sleep(400);
    onLog({
      stream: 'system',
      line: `[Stage: Ready] Device ${deviceId} booted and passed health check.`,
    });
    onStatus('Success');
    return {
      success: true,
      exitCode: 0,
      buildDir: '(remote-ota)',
      message: `Dry-run Remote OTA succeeded for ${deviceId}.`,
    };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${authToken}`,
  };

  try {
    onLog({
      stream: 'system',
      line: `[Stage: Remote Upload] Uploading to ${endpoint}/devices/${deviceId}/ota...`,
    });
    const uploadRes = await fetch(`${endpoint}/devices/${deviceId}/ota`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fqbn,
        sha256,
        verifySha256: ota.verifySha256,
        payloadBase64: btoa(unescape(encodeURIComponent(code))),
      }),
    });

    if (uploadRes.status === 401 || uploadRes.status === 403) {
      const msg = `OTA authentication rejected (${uploadRes.status}). Check your Auth Token.`;
      onLog({ stream: 'stderr', line: `[OTA] ${msg}` });
      onStatus('Error');
      return { success: false, exitCode: uploadRes.status, buildDir: '', message: msg };
    }
    if (!uploadRes.ok) {
      const errBody = await uploadRes.text();
      const msg = `Remote OTA upload failed (${uploadRes.status}): ${errBody.slice(0, 180)}`;
      onLog({ stream: 'stderr', line: `[OTA] ${msg}` });
      onStatus('Error');
      return { success: false, exitCode: uploadRes.status, buildDir: '', message: msg };
    }

    onLog({
      stream: 'system',
      line: `[Stage: Verify Boot] Checking health of ${deviceId}...`,
    });

    let healthy = false;
    let healthReason = 'Health endpoint did not return healthy=true';
    try {
      const healthRes = await fetch(`${endpoint}/devices/${deviceId}/health`, {
        method: 'GET',
        headers,
      });
      if (healthRes.ok) {
        const healthJson = (await healthRes.json()) as { healthy?: boolean; status?: string };
        healthy = healthJson.healthy === true || healthJson.status === 'ok';
      } else {
        healthReason = `Health check HTTP ${healthRes.status}`;
      }
    } catch (healthErr) {
      healthReason = String(healthErr);
    }

    if (!healthy) {
      onLog({
        stream: 'stderr',
        line: `[Stage: Rolled Back] Boot health check failed (${healthReason}). Triggering automatic rollback...`,
      });
      try {
        await fetch(`${endpoint}/devices/${deviceId}/rollback`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ reason: healthReason, failedSha256: sha256 }),
        });
        onLog({
          stream: 'system',
          line: `[Stage: Rolled Back] Device ${deviceId} reverted to previous verified firmware.`,
        });
      } catch (rbErr) {
        onLog({
          stream: 'stderr',
          line: `[OTA] Rollback request failed: ${String(rbErr)}`,
        });
      }
      onStatus('Error');
      return {
        success: false,
        exitCode: 1,
        buildDir: '',
        message: `Health check failed (${healthReason}); rolled back.`,
      };
    }

    onLog({
      stream: 'system',
      line: `[Stage: Ready] Device ${deviceId} verified boot and is online.`,
    });
    onStatus('Success');
    return {
      success: true,
      exitCode: 0,
      buildDir: '(remote-ota)',
      message: `Remote OTA complete on ${deviceId}.`,
    };
  } catch (err) {
    const msg = `Remote OTA network error: ${String(err)}`;
    onLog({ stream: 'stderr', line: `[OTA] ${msg}` });
    onStatus('Error');
    return { success: false, exitCode: 1, buildDir: '', message: msg };
  }
}
