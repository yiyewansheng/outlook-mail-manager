import { refreshAccountTokenAndPersist } from './mailService.ts';
import { nowIso, store } from './store.ts';
import type { AccountRecord } from './types.ts';

const CHECK_INTERVAL_MS = 60 * 60 * 1000; // Check every 60 minutes
const STARTUP_DELAY_MS = 15 * 1000; // Wait 15s after boot before initial keep-alive check
const CONCURRENCY = 3;
const BATCH_DELAY_MS = 350;

let schedulerTimer: NodeJS.Timeout | null = null;
let startupTimer: NodeJS.Timeout | null = null;
let isRunning = false;

function parseDateMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const normalized = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const ms = Date.parse(normalized);
  if (!Number.isNaN(ms)) return ms;
  const fallback = Date.parse(value);
  return Number.isNaN(fallback) ? null : fallback;
}

function getDueAccounts(): AccountRecord[] {
  const mode = (store.getSetting('refresh_strategy_mode', 'expiry') || 'expiry').toLowerCase();
  if (mode === 'disabled') {
    return [];
  }

  const outlookAccounts = store.state.accounts.filter(
    (acc) => acc.account_type !== 'imap' && Boolean(acc.client_id) && Boolean(acc.refresh_token)
  );
  if (outlookAccounts.length === 0) {
    return [];
  }

  const nowMs = Date.now();
  const intervalDays = Math.max(1, Number(store.getSetting('refresh_interval_days', '7')) || 7);
  const intervalMs = intervalDays * 24 * 60 * 60 * 1000;

  if (mode === 'legacy') {
    if (store.getSetting('enable_scheduled_refresh', 'true') !== 'true') {
      return [];
    }
    const lastScheduledMs = parseDateMs(store.getSetting('last_scheduled_refresh', ''));
    if (lastScheduledMs !== null && nowMs - lastScheduledMs < intervalMs) {
      return [];
    }
    return outlookAccounts;
  }

  // Default 'expiry' + active keep-alive mode:
  // Refresh any account that:
  // 1) has never succeeded a token refresh yet, OR
  // 2) is missing an expiry anchor (when include_missing_anchor is true), OR
  // 3) is within expiry_window_days of expiring, OR
  // 4) hasn't been successfully refreshed in the last `refresh_interval_days` (default 7 days)
  const windowDays = Math.max(1, Number(store.getSetting('refresh_token_expires_within_days', '7')) || 7);
  const windowMs = windowDays * 24 * 60 * 60 * 1000;
  const includeMissingAnchor =
    store.getSetting('refresh_token_include_missing_anchor', 'true') !== 'false';
  const retryCooldownMs = 6 * 60 * 60 * 1000; // Avoid hammering accounts that just failed

  return outlookAccounts.filter((acc) => {
    const lastAttemptMs = parseDateMs(acc.last_refresh_at);
    const lastSuccessMs = parseDateMs(acc.last_refresh_success_at);

    // If last attempt failed recently, wait for cooldown before retrying
    if (
      acc.last_refresh_status === 'failed' &&
      lastAttemptMs !== null &&
      nowMs - lastAttemptMs < retryCooldownMs
    ) {
      return false;
    }

    // Never refreshed yet
    if (lastSuccessMs === null) {
      return true;
    }

    // Active periodic keep-alive cycle (e.g. every 7 days)
    if (nowMs - lastSuccessMs >= intervalMs) {
      return true;
    }

    // Expiry window check
    const expiresMs = parseDateMs(acc.refresh_token_expires_at);
    if (expiresMs === null) {
      return includeMissingAnchor;
    }

    return expiresMs - nowMs <= windowMs;
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runKeepAliveCycle(trigger = 'scheduled'): Promise<{
  skipped: boolean;
  total: number;
  success: number;
  failed: number;
}> {
  if (isRunning) {
    return { skipped: true, total: 0, success: 0, failed: 0 };
  }

  const targets = getDueAccounts();
  if (targets.length === 0) {
    return { skipped: true, total: 0, success: 0, failed: 0 };
  }

  isRunning = true;
  let successCount = 0;
  let failedCount = 0;

  try {
    console.log(
      `[KeepAlive] Starting ${trigger} token refresh for ${targets.length} Outlook account(s)...`
    );

    for (let i = 0; i < targets.length; i += CONCURRENCY) {
      const batch = targets.slice(i, i + CONCURRENCY);
      const results = await Promise.all(
        batch.map(async (acc) => {
          try {
            return await refreshAccountTokenAndPersist(acc, trigger);
          } catch (err) {
            return {
              success: false,
              token_rotated: false,
              error: err instanceof Error ? err.message : String(err),
            };
          }
        })
      );

      for (const res of results) {
        if (res.success) successCount++;
        else failedCount++;
      }

      if (i + CONCURRENCY < targets.length) {
        await sleep(BATCH_DELAY_MS);
      }
    }

    store.setSetting('last_scheduled_refresh', nowIso());
    store.save();

    console.log(
      `[KeepAlive] Completed ${trigger} refresh: ${successCount} succeeded, ${failedCount} failed (total ${targets.length}).`
    );
  } finally {
    isRunning = false;
  }

  return {
    skipped: false,
    total: targets.length,
    success: successCount,
    failed: failedCount,
  };
}

export function startKeepAliveScheduler(): void {
  if (schedulerTimer || startupTimer) {
    return;
  }

  console.log(
    '[KeepAlive] Background Outlook token keep-alive scheduler started (checks every 60 minutes).'
  );

  startupTimer = setTimeout(() => {
    startupTimer = null;
    void runKeepAliveCycle('scheduled').catch((err) => {
      console.warn('[KeepAlive] Startup keep-alive run failed:', err);
    });
  }, STARTUP_DELAY_MS);
  startupTimer.unref();

  schedulerTimer = setInterval(() => {
    void runKeepAliveCycle('scheduled').catch((err) => {
      console.warn('[KeepAlive] Periodic keep-alive run failed:', err);
    });
  }, CHECK_INTERVAL_MS);
  schedulerTimer.unref();
}
