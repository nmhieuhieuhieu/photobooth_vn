"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { UserStats } from "./user-stats";
import { UserToolbar } from "./user-toolbar";
import { DataTable } from "./data-table";
import { getColumns, User } from "./columns";
import { useToast } from "@/hooks/use-toast";
import { UserFormDialog, UserFormValues } from "./modals/user-form-dialog";
import { TemporaryPasswordDialog } from "./modals/temporary-password-dialog";
import { BulkActionDialog } from "./modals/bulk-action-dialog";
import { DeleteUserDialog } from "./modals/delete-user-dialog";

interface UsersPageClientProps {
  initialData: User[];
  initialMeta: { total: number; page: number; pageSize: number; totalPages: number };
  initialStats: { total: number; active: number; disabled: number; admins: number };
}

export function UsersPageClient({ initialData, initialMeta, initialStats }: UsersPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState(initialData);
  const [meta, setMeta] = useState(initialMeta);
  const [stats, setStats] = useState(initialStats);
  const [selectedRows, setSelectedRows] = useState<User[]>([]);

  // Modals state
  const [formUser, setFormUser] = useState<User | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [tempPasswordUser, setTempPasswordUser] = useState<User | null>(null);
  const [tempPassword, setTempPassword] = useState<string>("");

  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  // URL state helpers
  const updateUrlParams = useCallback((updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "ALL" || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    router.push(`/admin/users?${params.toString()}`);
  }, [searchParams, router]);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/users?${searchParams.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Lỗi tải dữ liệu");
      setData(json.data.data);
      setMeta(json.data.meta);
      setStats(json.data.stats);
    } catch (error: unknown) {
      toast({ title: "Lỗi", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [searchParams, toast]);

  useEffect(() => {
    refreshData();
  }, [searchParams, refreshData]);

  // Map Backend Errors
  const mapBackendError = (code: string, message: string) => {
    switch (code) {
      case "SELF_ACTION_FORBIDDEN": return "Bạn không thể tự vô hiệu hóa/xóa tài khoản của chính mình.";
      case "LAST_ADMIN_PROTECTED": return "Không thể thực hiện. Hệ thống phải có ít nhất 1 quản trị viên đang hoạt động.";
      case "EMAIL_ALREADY_EXISTS": return "Email này đã được sử dụng bởi một tài khoản khác.";
      case "RATE_LIMITED": return "Bạn đã thực hiện thao tác quá nhiều lần. Vui lòng thử lại sau.";
      default: return message;
    }
  };

  // Actions
  const handleAddUser = () => {
    setFormUser(null);
    setIsFormOpen(true);
  };

  const handleSaveUser = async (values: UserFormValues) => {
    setIsSaving(true);
    try {
      const isEditing = !!formUser;
      const url = isEditing ? `/api/admin/users/${formUser.id}` : "/api/admin/users";
      const method = isEditing ? "PATCH" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isEditing ? values : { ...values, password: "TemporaryPassword123!" }),
      });
      const json = await res.json();
      
      if (!res.ok) {
        throw new Error(mapBackendError(json.error?.code, json.error?.message));
      }
      
      toast({ title: "Thành công", description: isEditing ? "Đã cập nhật người dùng" : "Đã thêm người dùng mới" });
      setIsFormOpen(false);
      refreshData();
    } catch (error: unknown) {
      toast({ title: "Lỗi", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleGenerateTempPassword = async (user: User) => {
    try {
      const res = await fetch(`/api/admin/users/${user.id}/reset-password`, { 
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "GENERATE_TEMPORARY_PASSWORD" }) 
      });
      const json = await res.json();
      if (!res.ok) throw new Error(mapBackendError(json.error?.code, json.error?.message));
      
      setTempPassword(json.data.temporaryPassword);
      setTempPasswordUser(user);
    } catch (error: unknown) {
      toast({ title: "Lỗi", description: (error as Error).message, variant: "destructive" });
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUser) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteUser.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(mapBackendError(json.error?.code, json.error?.message));
      
      toast({ title: "Thành công", description: "Đã xóa người dùng." });
      setIsDeleteOpen(false);
      refreshData();
    } catch (error: unknown) {
      toast({ title: "Lỗi", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkAction = async (actionType: string, value: string) => {
    if (selectedRows.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const userIds = selectedRows.map(u => u.id);
      
      let apiAction = actionType;
      let apiRole = undefined;
      
      if (actionType === "STATUS") {
        apiAction = value === "ACTIVE" ? "ACTIVATE" : "DISABLE";
      } else if (actionType === "ROLE") {
        apiAction = "CHANGE_ROLE";
        apiRole = value;
      }

      const res = await fetch(`/api/admin/users/bulk-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: apiAction, userIds, role: apiRole })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(mapBackendError(json.error?.code, json.error?.message));
      
      toast({ title: "Thành công", description: `Đã xử lý ${json.data.count} người dùng.` });
      setIsBulkOpen(false);
      refreshData();
    } catch (error: unknown) {
      toast({ title: "Lỗi", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const columns = getColumns({
    onEdit: (user) => { setFormUser(user); setIsFormOpen(true); },
    onGenerateTempPassword: handleGenerateTempPassword,
    onDelete: (user) => { setDeleteUser(user); setIsDeleteOpen(true); },
  });

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Quản lý người dùng</h1>
          <p className="text-gray-500 mt-1 text-sm">Quản lý tài khoản, phân quyền và trạng thái của người dùng.</p>
        </div>
      </div>

      <UserStats stats={stats} />

      <UserToolbar 
        search={searchParams.get("search") || ""}
        onSearchChange={(val) => updateUrlParams({ search: val, page: "1" })}
        role={searchParams.get("role") || "ALL"}
        onRoleChange={(val) => updateUrlParams({ role: val, page: "1" })}
        status={searchParams.get("status") || "ALL"}
        onStatusChange={(val) => updateUrlParams({ status: val, page: "1" })}
        onAddUser={handleAddUser}
      />

      {selectedRows.length > 0 && (
        <div className="bg-purple-50 border border-purple-100 rounded-lg p-3 mb-4 flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2">
          <span className="text-sm text-purple-800 font-medium ml-2">Đã chọn {selectedRows.length} người dùng</span>
          <button 
            onClick={() => setIsBulkOpen(true)}
            className="text-sm bg-white border border-purple-200 text-purple-700 hover:bg-purple-50 px-3 py-1.5 rounded-md font-medium transition-colors shadow-sm"
          >
            Thao tác hàng loạt
          </button>
        </div>
      )}

      <DataTable 
        columns={columns} 
        data={data} 
        pageCount={meta.totalPages}
        currentPage={meta.page}
        onPageChange={(page) => updateUrlParams({ page: page.toString() })}
        onSelectionChange={setSelectedRows}
        isLoading={isLoading}
      />

      <UserFormDialog 
        user={formUser} isOpen={isFormOpen} isSaving={isSaving} 
        onClose={() => setIsFormOpen(false)} onSave={handleSaveUser} 
      />
      <TemporaryPasswordDialog 
        user={tempPasswordUser} temporaryPassword={tempPassword} 
        onClose={() => { setTempPassword(""); setTempPasswordUser(null); }} 
      />
      <DeleteUserDialog 
        user={deleteUser} isOpen={isDeleteOpen} isDeleting={isDeleting} 
        onClose={() => setIsDeleteOpen(false)} onConfirm={handleDeleteUser} 
      />
      <BulkActionDialog 
        users={selectedRows} isOpen={isBulkOpen} isProcessing={isBulkProcessing} 
        onClose={() => setIsBulkOpen(false)} onConfirm={handleBulkAction} 
      />
    </div>
  );
}
