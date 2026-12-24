import type { XiaozhiConfig, XiaozhiTestResult } from '../types/ide';

/**
 * Xiaozhi AI Cloud client.
 *
 * - Endpoint is configurable (Settings UI or build-time `VITE_XIAOZHI_ENDPOINT`)
 *   so a self-hosted / regional Xiaozhi endpoint can be swapped without code edits.
 * - The API key is session-only (held in React state): it is never hardcoded,
 *   never persisted to disk, and never sent anywhere except the configured endpoint.
 * - Connection test performs a small authenticated probe and reports clean,
 *   human-readable failures for auth, network, and timeout cases.
 */

export const DEFAULT_XIAOZHI_ENDPOINT =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_XIAOZHI_ENDPOINT) ||
  'https://api.xiaozhi.me';

export const EMPTY_XIAOZHI_CONFIG: XiaozhiConfig = {
  endpoint: DEFAULT_XIAOZHI_ENDPOINT,
  apiKey: '',
  agentId: '',
};

const TEST_TIMEOUT_MS = 12000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function normalizeEndpoint(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export async function testXiaozhiConnection(
  config: XiaozhiConfig,
  dryRun: boolean
): Promise<XiaozhiTestResult> {
  const endpoint = normalizeEndpoint(config.endpoint || DEFAULT_XIAOZHI_ENDPOINT);

  if (!endpoint.startsWith('https://')) {
    return {
      status: 'error',
      message: 'Xiaozhi endpoint must start with https:// (secure connection required).',
      httpStatus: null,
      latencyMs: null,
    };
  }

  if (dryRun) {
    await sleep(350);
    return {
      status: 'unavailable',
      message:
        'Dry-Run / Mock mode is ON — skipped the live Xiaozhi probe. Turn Mock CLI off in Settings to test the real endpoint.',
      httpStatus: null,
      latencyMs: null,
    };
  }

  const started = Date.now();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), TEST_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (config.apiKey.trim()) {
      headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    }
    if (config.agentId.trim()) {
      headers['X-Agent-Id'] = config.agentId.trim();
    }

    // Lightweight probe: many Xiaozhi deployments expose the root or a
    // health route; any HTTP response proves reachability, while 401/403
    // specifically means the key was rejected.
    const res = await fetch(endpoint, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;

    if (res.status === 401 || res.status === 403) {
      return {
        status: 'error',
        message: `Xiaozhi authentication failed (${res.status}). Check or replace your API key in Settings.`,
        httpStatus: res.status,
        latencyMs,
      };
    }
    if (res.status === 404) {
      return {
        status: 'error',
        message:
          'Xiaozhi endpoint was reached but returned 404 — check the base URL (custom domain / API path may differ).',
        httpStatus: res.status,
        latencyMs,
      };
    }
    if (!res.ok && res.status >= 500) {
      return {
        status: 'error',
        message: `Xiaozhi server error (${res.status}) at ${endpoint}. Try again later or check the endpoint.`,
        httpStatus: res.status,
        latencyMs,
      };
    }
    return {
      status: 'ok',
      message: `Connected to Xiaozhi AI Cloud (${res.status}) in ${latencyMs} ms.`,
      httpStatus: res.status,
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        status: 'error',
        message: `Xiaozhi connection timed out after ${TEST_TIMEOUT_MS / 1000}s. Check network, endpoint, or custom domain.`,
        httpStatus: null,
        latencyMs,
      };
    }
    return {
      status: 'error',
      message: `Could not reach Xiaozhi endpoint ${endpoint}: ${String(err)}. Check the URL and your network connection.`,
      httpStatus: null,
      latencyMs,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
