interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitRecord>();

/**
 * Basic in-memory rate limiter per IP address.
 */
export function checkRateLimit(
  ip: string,
  keyPrefix: string,
  limit: number,
  windowSeconds: number
): { success: boolean; remaining: number; reset: number } {
  const key = `${keyPrefix}:${ip}`;
  const now = Date.now();
  const record = store.get(key);

  // Clean up expired
  if (!record || now > record.resetAt) {
    const nextRecord = { count: 1, resetAt: now + windowSeconds * 1000 };
    store.set(key, nextRecord);
    return { success: true, remaining: limit - 1, reset: nextRecord.resetAt };
  }

  if (record.count >= limit) {
    return { success: false, remaining: 0, reset: record.resetAt };
  }

  record.count += 1;
  return { success: true, remaining: limit - record.count, reset: record.resetAt };
}
