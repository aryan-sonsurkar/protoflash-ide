export type FlashStatus = 'Idle' | 'Compiling' | 'Uploading' | 'Success' | 'Error';

export type ThemeMode = 'dark' | 'light';

export type DrawerTab = 'console' | 'serial';

export type TargetBoard = 'esp32' | 'esp32s3' | 'xiao-esp32' | 'uno' | 'nano' | 'microbit';

export type CodeLanguage = 'cpp' | 'python';

export type FlashTransport = 'usb' | 'ota';

export type AiProviderId = 'openrouter' | 'nvidia' | 'openai' | 'anthropic' | 'custom';

export interface AiAgentConfig {
  provider: AiProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface OtaConfig {
  endpoint: string;
  deviceId: string;
  authToken: string;
  verifySha256: boolean;
}

/** Xiaozhi AI Cloud connection settings. The API key is session-only:
 *  it is never persisted to disk or bundled defaults (no hardcoded secrets). */
export interface XiaozhiConfig {
  endpoint: string;
  apiKey: string;
  agentId: string;
}

export type XiaozhiTestStatus = 'idle' | 'testing' | 'ok' | 'error' | 'unavailable';

export interface XiaozhiTestResult {
  status: XiaozhiTestStatus;
  message: string;
  httpStatus: number | null;
  latencyMs: number | null;
}

export type AppUpdateState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'installing'
  | 'up-to-date'
  | 'error'
  | 'unavailable';

export interface AppUpdateInfo {
  state: AppUpdateState;
  currentVersion: string;
  availableVersion: string | null;
  releaseNotes: string | null;
  progressPercent: number | null;
  message: string;
}

export interface DiffLine {
  type: 'context' | 'add' | 'remove';
  text: string;
}

export interface TargetBoardConfig {
  id: TargetBoard;
  name: string;
  shortName: string;
  fqbn: string;
  description: string;
  defaultBaud: number;
  supportedLanguages: CodeLanguage[];
  defaultLanguage: CodeLanguage;
  /** Board has Wi-Fi + OTA support, so the Remote OTA transport is offered. */
  otaCapable?: boolean;
  /** Default onboard/user LED pin literal used by templates (e.g. '21'). */
  defaultLedPin?: string;
  /** Short pinout note shown in board metadata / used for template defaults. */
  pinoutNote?: string;
}

export interface BoardProfile {
  id: string;
  name: string;
  fqbn: string;
  description: string;
  defaultBaud: number;
}

export interface SerialPortInfo {
  portName: string;
  portType: string;
  manufacturer: string | null;
  product: string | null;
  vid: number | null;
  pid: number | null;
  isEsp32Likely: boolean;
}

export interface CliStatus {
  available: boolean;
  resolvedPath: string | null;
  version: string | null;
  error: string | null;
}

export interface CliLogEvent {
  stream: 'stdout' | 'stderr' | 'system';
  line: string;
}

export interface CliRunResult {
  success: boolean;
  exitCode: number | null;
  buildDir: string;
  message: string;
}

export interface SerialDataEvent {
  port: string;
  data: string;
}

export interface ConsoleLine {
  id: string;
  timestamp: string;
  stream: 'stdout' | 'stderr' | 'system';
  text: string;
}

export interface ProjectMetadata {
  name: string;
  boardId: string;
  language?: CodeLanguage;
  fqbn: string;
  port: string;
  baudRate: number;
  updatedAt: string;
}

export interface ProjectFile {
  schemaVersion: 1;
  metadata: ProjectMetadata;
  workspaceState: Record<string, unknown>;
  cppOverride?: {
    enabled: boolean;
    code: string;
  };
}

export interface StarterTemplate {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  boardId: TargetBoard;
  language: CodeLanguage;
  workspaceState: Record<string, unknown>;
}
