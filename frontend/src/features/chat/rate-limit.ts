const WINDOW_MS = 60_000;
const MAX_KEYS = 1000;

/** Har kalit (IP) uchun oxirgi 60 soniyadagi so‘rovlarni sanaydi (xotirada, bitta jarayon). */
export function createRateLimiter(limit: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();

  /** Ruxsat bo‘lsa 0, aks holda necha soniya kutish kerakligini qaytaradi. */
  return function retryAfter(key: string): number {
    const time = now();
    if (hits.size >= MAX_KEYS) {
      for (const [other, times] of hits) {
        if (time - times[times.length - 1] >= WINDOW_MS) hits.delete(other);
      }
    }
    const recent = (hits.get(key) ?? []).filter((hit) => time - hit < WINDOW_MS);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return Math.ceil((WINDOW_MS - (time - recent[0])) / 1000);
    }
    hits.set(key, [...recent, time]);
    return 0;
  };
}
