import { describe, it, expect, vi, beforeEach } from 'vitest';
import { rateLimiter } from '../../lib/services/rate-limit';

describe('Rate Limiter', () => {
  beforeEach(() => {
    // Reset internal state if needed, or wait
  });

  it('Cho phép truy cập trong giới hạn', async () => {
    const key = `test_key_${Date.now()}`;
    const result1 = await rateLimiter.check(key, 5, 1000);
    const result2 = await rateLimiter.check(key, 5, 1000);
    expect(result1).toBe(false);
    expect(result2).toBe(false);
  });

  it('Bị chặn sau 5 lần sai mật khẩu (quá giới hạn)', async () => {
    const key = `test_limit_${Date.now()}`;
    for (let i = 0; i < 5; i++) {
      await rateLimiter.check(key, 5, 1000);
    }
    const result = await rateLimiter.check(key, 5, 1000);
    expect(result).toBe(true);
  });
});
