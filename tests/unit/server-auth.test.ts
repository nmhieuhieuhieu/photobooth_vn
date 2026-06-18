import { describe, it, expect, vi, beforeEach } from 'vitest';
import { requireAdmin } from '../../lib/auth/server-auth';

// Mock the NextAuth getServerSession
vi.mock('next-auth/next', () => ({
  getServerSession: vi.fn(),
}));

const { mockFindUnique } = vi.hoisted(() => ({
  mockFindUnique: vi.fn(),
}));

// Mock Prisma
vi.mock('@prisma/client', () => {
  return {
    PrismaClient: vi.fn().mockImplementation(() => ({
      user: {
        findUnique: mockFindUnique,
      },
    })),
  };
});

import { getServerSession } from 'next-auth/next';

describe('requireAdmin()', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('trả về 401 khi chưa đăng nhập', async () => {
    (getServerSession as any).mockResolvedValue(null);
    const result = await requireAdmin();
    expect(result.authorized).toBe(false);
    expect(result.status).toBe(401);
  });

  it('trả về 403 khi role là CUSTOMER', async () => {
    (getServerSession as any).mockResolvedValue({
      user: { email: 'customer@test.com' },
    });
    mockFindUnique.mockResolvedValue({
      email: 'customer@test.com',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    });
    const result = await requireAdmin();
    expect(result.authorized).toBe(false);
    expect(result.status).toBe(403);
  });

  it('trả về 403 khi ADMIN bị vô hiệu hóa', async () => {
    (getServerSession as any).mockResolvedValue({
      user: { email: 'admin@test.com' },
    });
    mockFindUnique.mockResolvedValue({
      email: 'admin@test.com',
      role: 'ADMIN',
      status: 'DISABLED',
    });
    const result = await requireAdmin();
    expect(result.authorized).toBe(false);
    expect(result.status).toBe(403);
  });

  it('cho phép truy cập khi là ADMIN và ACTIVE', async () => {
    const adminUser = {
      id: '1',
      email: 'admin@test.com',
      role: 'ADMIN',
      status: 'ACTIVE',
    };
    (getServerSession as any).mockResolvedValue({
      user: { email: 'admin@test.com' },
    });
    mockFindUnique.mockResolvedValue(adminUser);
    
    const result = await requireAdmin();
    expect(result.authorized).toBe(true);
    expect(result.user).toEqual(adminUser);
  });
});

import { requireAuthenticatedUser } from '../../lib/auth/server-auth';

describe('requireAuthenticatedUser()', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('trả về 401 khi chưa đăng nhập', async () => {
    (getServerSession as any).mockResolvedValue(null);
    const result = await requireAuthenticatedUser();
    expect(result.authorized).toBe(false);
    expect(result.status).toBe(401);
  });

  it('trả về 403 khi tài khoản bị vô hiệu hóa (disabled)', async () => {
    (getServerSession as any).mockResolvedValue({
      user: { email: 'customer@test.com' },
    });
    mockFindUnique.mockResolvedValue({
      email: 'customer@test.com',
      role: 'CUSTOMER',
      status: 'DISABLED',
    });
    const result = await requireAuthenticatedUser();
    expect(result.authorized).toBe(false);
    expect(result.status).toBe(403);
  });

  it('cho phép truy cập khi là user ACTIVE', async () => {
    const normalUser = {
      id: '2',
      email: 'customer@test.com',
      role: 'CUSTOMER',
      status: 'ACTIVE',
    };
    (getServerSession as any).mockResolvedValue({
      user: { email: 'customer@test.com' },
    });
    mockFindUnique.mockResolvedValue(normalUser);
    
    const result = await requireAuthenticatedUser();
    expect(result.authorized).toBe(true);
    expect(result.user).toEqual(normalUser);
  });
});
