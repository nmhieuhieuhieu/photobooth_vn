import { z } from 'zod';
import { Role, Status } from '@prisma/client';

export const queryUsersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  role: z.nativeEnum(Role).optional(),
  status: z.nativeEnum(Status).optional(),
  sortBy: z.enum(['createdAt', 'name', 'email', 'role', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const createUserSchema = z.object({
  name: z.string().min(1, "Tên không được để trống").max(255),
  email: z.string().email("Email không hợp lệ").max(255).transform(val => val.trim().toLowerCase()),
  password: z.string().min(16, "Mật khẩu phải có ít nhất 16 ký tự")
    .regex(/[A-Z]/, "Cần có ít nhất một chữ hoa")
    .regex(/[a-z]/, "Cần có ít nhất một chữ thường")
    .regex(/[0-9]/, "Cần có ít nhất một số")
    .regex(/[\W_]/, "Cần có ít nhất một ký tự đặc biệt"),
  role: z.nativeEnum(Role).default(Role.CUSTOMER),
  status: z.nativeEnum(Status).default(Status.ACTIVE),
});

export const updateUserSchema = z.object({
  name: z.string().min(1, "Tên không được để trống").max(255).optional(),
  role: z.nativeEnum(Role).optional(),
  status: z.nativeEnum(Status).optional(),
});

export const bulkActionSchema = z.object({
  action: z.enum(['ACTIVATE', 'DISABLE', 'CHANGE_ROLE', 'DELETE']),
  userIds: z.array(z.string().cuid()).min(1, "Vui lòng chọn ít nhất một người dùng"),
  role: z.nativeEnum(Role).optional(), // Used when action is CHANGE_ROLE
}).refine(data => {
  if (data.action === 'CHANGE_ROLE' && !data.role) {
    return false;
  }
  return true;
}, {
  message: "Vui lòng chỉ định role mới",
  path: ["role"],
});

export const resetPasswordSchema = z.object({
  mode: z.enum(['GENERATE_TEMPORARY_PASSWORD']),
  // In the future, we could add a CUSTOM_PASSWORD mode where admin types a password.
});
