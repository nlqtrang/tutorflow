export interface RetryOptions {
  retries?: number;
  baseMs?: number;
  isRetryable?: (e: unknown) => boolean;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function isRetryableGoogleError(e: unknown): boolean {
  if (typeof e !== "object" || e === null) return false;
  const err = e as { status?: unknown; code?: unknown; response?: { status?: unknown } };
  const status = Number(err.status ?? err.response?.status ?? err.code);
  if (status === 429 || (status >= 500 && status < 600)) return true;
  return err.code === "ECONNRESET" || err.code === "ETIMEDOUT";
}

/** Thử lại với backoff 500ms, 1s, 2s... cho lỗi tạm thời. */
export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T> {
  const { retries = 3, baseMs = 500, isRetryable = isRetryableGoogleError, sleep = defaultSleep } = opts;
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= retries || !isRetryable(e)) throw e;
      await sleep(baseMs * 2 ** attempt);
    }
  }
}
