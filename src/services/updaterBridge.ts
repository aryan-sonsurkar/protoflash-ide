import type { Update } from '@tauri-apps/plugin-updater';
import { isTauriRuntime } from './ideBridge';
import type { AppUpdateInfo } from '../types/ide';

/**
 * Tauri auto-updater bridge.
 *
 * The Rust updater plugin reads its endpoints/pubkey from
 * `src-tauri/tauri.conf.json` (`plugins.updater`). Updates are served from
 * GitHub Releases — `releases/latest/download/latest.json` on
 * `aryan-sonsurkar/protoflash-ide`, published by
 * `.github/workflows/release.yml` (tauri-action with repo-secret signing
 * keys) — so no custom domain or web hosting is needed. The manifest URL
 * shown here is driven by, in priority order:
 *   1. the Settings override (`protoflash_updater_endpoint`, localStorage)
 *   2. build-time env `VITE_UPDATER_ENDPOINT`
 *   3. the GitHub Releases default below
 *
 * Release signing keys are NOT handled here: the public key is embedded in
 * tauri.conf.json, and the private key (`TAURI_SIGNING_PRIVATE_KEY` +
 * `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`) exists only as GitHub repo secrets
 * used by the release workflow. Never commit the private key.
 */

export const UPDATER_ENDPOINT_STORAGE_KEY = 'protoflash_updater_endpoint';
export const DEFAULT_UPDATER_ENDPOINT =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_UPDATER_ENDPOINT) ||
  'https://github.com/aryan-sonsurkar/protoflash-ide/releases/latest/download/latest.json';

export const APP_VERSION = '0.1.2';

export function resolveUpdaterEndpoint(): string {
  try {
    const stored = localStorage.getItem(UPDATER_ENDPOINT_STORAGE_KEY)?.trim();
    if (stored) return stored;
  } catch {
    // localStorage may be unavailable (e.g. restricted webview) — fall through.
  }
  return DEFAULT_UPDATER_ENDPOINT;
}

export function saveUpdaterEndpoint(endpoint: string): void {
  try {
    const trimmed = endpoint.trim();
    if (trimmed) localStorage.setItem(UPDATER_ENDPOINT_STORAGE_KEY, trimmed);
    else localStorage.removeItem(UPDATER_ENDPOINT_STORAGE_KEY);
  } catch {
    // Ignore storage failures; the in-memory value still applies this session.
  }
}

let pendingUpdate: Update | null = null;

function baseInfo(message: string): AppUpdateInfo {
  return {
    state: 'idle',
    currentVersion: APP_VERSION,
    availableVersion: null,
    releaseNotes: null,
    progressPercent: null,
    message,
  };
}

/** Check the configured updater endpoint for a newer release. */
export async function checkForAppUpdate(): Promise<AppUpdateInfo> {
  if (!isTauriRuntime()) {
    return {
      ...baseInfo(
        'Auto-update runs in the desktop (Tauri) app only. Available endpoint: ' +
          resolveUpdaterEndpoint()
      ),
      state: 'unavailable',
    };
  }

  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: 30000 });
    if (!update) {
      pendingUpdate = null;
      return {
        ...baseInfo(`ProtoFlash IDE v${APP_VERSION} is up to date.`),
        state: 'up-to-date',
      };
    }
    pendingUpdate = update;
    return {
      state: 'available',
      currentVersion: update.currentVersion,
      availableVersion: update.version,
      releaseNotes: update.body ?? null,
      progressPercent: null,
      message: `Update available: v${update.currentVersion} → v${update.version}`,
    };
  } catch (err) {
    // Most common cause before release setup: updater plugin is inactive
    // or no endpoint/pubkey is configured in tauri.conf.json yet.
    return {
      ...baseInfo(
        `Update check failed: ${String(err)}. If releases are not configured yet, set plugins.updater in src-tauri/tauri.conf.json (endpoint + pubkey) and restart the app.`
      ),
      state: 'error',
    };
  }
}

/** Download the pending update (if any) and install it, reporting progress. */
export async function downloadAndInstallAppUpdate(
  onProgress?: (percent: number | null) => void
): Promise<AppUpdateInfo> {
  if (!pendingUpdate) {
    return {
      ...baseInfo('No update is ready to install. Run "Check for updates" first.'),
      state: 'error',
    };
  }

  let downloaded = 0;
  let total: number | undefined;
  try {
    await pendingUpdate.downloadAndInstall((event) => {
      if (event.event === 'Started') {
        total = event.data.contentLength;
        onProgress?.(0);
      } else if (event.event === 'Progress') {
        downloaded += event.data.chunkLength;
        onProgress?.(
          total && total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : null
        );
      } else if (event.event === 'Finished') {
        onProgress?.(100);
      }
    });
    const version = pendingUpdate.version;
    pendingUpdate = null;
    return {
      state: 'installing',
      currentVersion: APP_VERSION,
      availableVersion: version,
      releaseNotes: null,
      progressPercent: 100,
      message: `Update v${version} installed. Restart ProtoFlash IDE to finish.`,
    };
  } catch (err) {
    return {
      ...baseInfo(`Update download/install failed: ${String(err)}`),
      state: 'error',
    };
  }
}

/** Release the pending update resource without installing. */
export async function discardPendingUpdate(): Promise<void> {
  try {
    await pendingUpdate?.close();
  } catch {
    // Best effort only.
  }
  pendingUpdate = null;
}
