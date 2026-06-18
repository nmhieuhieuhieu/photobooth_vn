export interface RateLimiter {
  check(key: string, limit: number, windowMs: number): Promise<boolean>;
}

// In-memory implementation for development ONLY
// DO NOT USE IN PRODUCTION without a distributed store like Redis
class MemoryRateLimiter implements RateLimiter {
  private store: Map<string, { count: number; expiresAt: number }> = new Map();

  constructor() {
    // Cleanup expired records
    setInterval(() => {
      const now = Date.now();
      this.store.forEach((value, key) => {
        if (value.expiresAt < now) {
          this.store.delete(key);
        }
      });
    }, 60 * 1000).unref(); // unref so it doesn't block Node.js exit
  }

  async check(key: string, limit: number, windowMs: number): Promise<boolean> {
    const now = Date.now();
    const record = this.store.get(key);

    if (!record || record.expiresAt < now) {
      this.store.set(key, { count: 1, expiresAt: now + windowMs });
      return false;
    }

    if (record.count >= limit) {
      return true;
    }

    record.count += 1;
    this.store.set(key, record);
    return false;
  }
}

export const rateLimiter: RateLimiter = new MemoryRateLimiter();
