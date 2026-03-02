"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { adminUserApi, UserDTO } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Shield, ShieldOff, ChevronLeft, ChevronRight, Search } from "lucide-react";

type UserRole = "ADMIN" | "USER";
type RoleFilter = "ALL" | UserRole;
type PendingAction =
  | { type: "single"; userId: number; username: string; newRole: UserRole }
  | { type: "batch"; userIds: number[]; newRole: UserRole }
  | null;

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [batchRole, setBatchRole] = useState<UserRole>("USER");
  const [batchUpdating, setBatchUpdating] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [editTarget, setEditTarget] = useState<UserDTO | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      const normalized = searchInput.trim();
      setKeyword(normalized);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(0);
  }, [keyword, roleFilter, pageSize]);

  const fetchUsers = useCallback(async (p: number) => {
    try {
      setLoading(true);
      const res = await adminUserApi.list(p, pageSize, {
        keyword: keyword || undefined,
        role: roleFilter === "ALL" ? undefined : roleFilter,
      });
      if (res.data.success) {
        const content = res.data.data.content;
        setUsers(content);
        setTotalPages(res.data.data.totalPages);
        setTotalElements(res.data.data.totalElements);
        const pageUserIds = new Set(content.map((u) => u.id));
        setSelectedIds((prev) =>
          prev.filter((id) => {
            if (!pageUserIds.has(id)) return false;
            return id !== currentUser?.userId;
          })
        );
      } else {
        toast.error(res.data.message || "Failed to load users");
      }
    } catch {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [keyword, roleFilter, pageSize, currentUser?.userId]);

  useEffect(() => {
    fetchUsers(page);
  }, [page, fetchUsers]);

  const adminCount = users.filter((u) => u.role === "ADMIN").length;
  const selectableUsers = users.filter((u) => u.id !== currentUser?.userId);
  const allSelected = selectableUsers.length > 0 && selectableUsers.every((u) => selectedIds.includes(u.id));
  const selectedUsers = users.filter((u) => selectedIds.includes(u.id));
  const batchCandidates = selectedUsers.filter((u) => u.role !== batchRole);
  const isBusy = batchUpdating || updatingUserId !== null || savingEdit;

  const toggleSelectAll = (checked: boolean) => {
    if (!checked) {
      setSelectedIds([]);
      return;
    }
    setSelectedIds(selectableUsers.map((u) => u.id));
  };

  const toggleSelectOne = (userId: number, checked: boolean) => {
    setSelectedIds((prev) => {
      if (checked) {
        if (prev.includes(userId)) return prev;
        return [...prev, userId];
      }
      return prev.filter((id) => id !== userId);
    });
  };

  const requestSingleRoleChange = (userId: number, username: string, newRole: UserRole) => {
    if (userId === currentUser?.userId) {
      toast.error("You cannot change your own role");
      return;
    }
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === newRole) {
      return;
    }
    setPendingAction({ type: "single", userId, username, newRole });
  };

  const requestBatchRoleChange = () => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one user");
      return;
    }
    if (batchCandidates.length === 0) {
      toast.error("Selected users are already in the target role");
      return;
    }
    setPendingAction({
      type: "batch",
      userIds: batchCandidates.map((u) => u.id),
      newRole: batchRole,
    });
  };

  const openEditDialog = (user: UserDTO) => {
    setEditTarget(user);
    setEditUsername(user.username);
    setEditEmail(user.email);
  };

  const closeEditDialog = (force = false) => {
    if (savingEdit && !force) return;
    setEditTarget(null);
    setEditUsername("");
    setEditEmail("");
  };

  const applySingleRoleChange = async (userId: number, newRole: UserRole) => {
    setUpdatingUserId(userId);
    try {
      const res = await adminUserApi.updateRole(userId, newRole);
      if (res.data.success) {
        toast.success(`Role updated to ${newRole}`);
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
      } else {
        toast.error(res.data.message || "Failed to update role");
      }
    } catch {
      toast.error("Failed to update role");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const applyBatchRoleChange = async (userIds: number[], newRole: UserRole) => {
    setBatchUpdating(true);
    try {
      const results = await Promise.allSettled(
        userIds.map((userId) => adminUserApi.updateRole(userId, newRole))
      );

      const successIds: number[] = [];
      let failedCount = 0;

      results.forEach((result, idx) => {
        const targetId = userIds[idx];
        if (result.status === "fulfilled" && result.value.data.success) {
          successIds.push(targetId);
        } else {
          failedCount += 1;
        }
      });

      if (successIds.length > 0) {
        setUsers((prev) =>
          prev.map((u) => (successIds.includes(u.id) ? { ...u, role: newRole } : u))
        );
        setSelectedIds((prev) => prev.filter((id) => !successIds.includes(id)));
      }

      if (failedCount === 0) {
        toast.success(`Updated ${successIds.length} user(s) to ${newRole}`);
      } else {
        toast.error(`Updated ${successIds.length} user(s), ${failedCount} failed`);
      }
    } finally {
      setBatchUpdating(false);
    }
  };

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    if (pendingAction.type === "single") {
      await applySingleRoleChange(pendingAction.userId, pendingAction.newRole);
    } else {
      await applyBatchRoleChange(pendingAction.userIds, pendingAction.newRole);
    }
    setPendingAction(null);
  };

  const submitEditUser = async () => {
    if (!editTarget) return;
    const username = editUsername.trim();
    const email = editEmail.trim();

    if (username.length < 3 || username.length > 50) {
      toast.error("Username must be 3-50 characters");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await adminUserApi.updateUser(editTarget.id, { username, email });
      if (res.data.success) {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === editTarget.id ? { ...u, username: res.data.data.username, email: res.data.data.email } : u
          )
        );
        toast.success("User info updated");
        closeEditDialog(true);
      } else {
        toast.error(res.data.message || "Failed to update user info");
      }
    } catch {
      toast.error("Failed to update user info");
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDescription = useMemo(() => {
    if (!pendingAction) return "";
    if (pendingAction.type === "single") {
      return `Change ${pendingAction.username}'s role to ${pendingAction.newRole}?`;
    }
    return `Change ${pendingAction.userIds.length} selected user(s) to ${pendingAction.newRole}?`;
  }, [pendingAction]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="text-muted-foreground mt-1">
          {totalElements} users matched
        </p>
      </div>

      <div className="rounded-lg border bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by ID, username, or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Select
              value={roleFilter}
              onValueChange={(val: RoleFilter) => setRoleFilter(val)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Roles</SelectItem>
                <SelectItem value="ADMIN">ADMIN</SelectItem>
                <SelectItem value="USER">USER</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => {
                setPage(0);
                setPageSize(Number(val));
              }}
            >
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 / page</SelectItem>
                <SelectItem value="20">20 / page</SelectItem>
                <SelectItem value="50">50 / page</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="rounded-md bg-muted px-2 py-1">Current page: {users.length}</span>
          <span className="rounded-md bg-muted px-2 py-1">Admins: {adminCount}</span>
          <span className="rounded-md bg-muted px-2 py-1">Selected: {selectedIds.length}</span>
          <Button
            variant="outline"
            size="xs"
            onClick={() => fetchUsers(page)}
            disabled={isBusy || loading}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => {
              setSearchInput("");
              setKeyword("");
              setRoleFilter("ALL");
              setPage(0);
              setSelectedIds([]);
            }}
            disabled={isBusy || loading}
          >
            Reset Filters
          </Button>
        </div>
      </div>

      <div className="rounded-lg border bg-white p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-muted-foreground">
            Batch role update for selected users
          </p>
          <div className="flex gap-2">
            <Select
              value={batchRole}
              onValueChange={(val: UserRole) => setBatchRole(val)}
              disabled={selectedIds.length === 0 || batchUpdating}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USER">USER</SelectItem>
                <SelectItem value="ADMIN">ADMIN</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="default"
              disabled={selectedIds.length === 0 || batchUpdating}
              onClick={requestBatchRoleChange}
            >
              Apply to Selected
            </Button>
            <Button
              variant="outline"
              disabled={selectedIds.length === 0 || batchUpdating}
              onClick={() => setSelectedIds([])}
            >
              Clear Selection
            </Button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={(checked) => toggleSelectAll(checked === true)}
                  aria-label="Select all users on current page"
                  disabled={selectableUsers.length === 0 || batchUpdating}
                />
              </TableHead>
              <TableHead className="w-16">ID</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Registered</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  No users match current filters
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.includes(u.id)}
                      onCheckedChange={(checked) => toggleSelectOne(u.id, checked === true)}
                      aria-label={`Select user ${u.username}`}
                      disabled={u.id === currentUser?.userId || batchUpdating}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-sm">{u.id}</TableCell>
                  <TableCell className="font-medium">{u.username}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                      {u.role === "ADMIN" ? (
                        <Shield className="mr-1 h-3 w-3" />
                      ) : (
                        <ShieldOff className="mr-1 h-3 w-3" />
                      )}
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    {u.id === currentUser?.userId ? (
                      <span className="text-xs text-muted-foreground">You</span>
                    ) : (
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8"
                          disabled={isBusy}
                          onClick={() => openEditDialog(u)}
                        >
                          Edit
                        </Button>
                        <Select
                          value={u.role as UserRole}
                          disabled={updatingUserId === u.id || batchUpdating || savingEdit}
                          onValueChange={(val: UserRole) =>
                            requestSingleRoleChange(u.id, u.username, val)
                          }
                        >
                          <SelectTrigger className="h-8 w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="USER">USER</SelectItem>
                            <SelectItem value="ADMIN">ADMIN</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0 || loading || isBusy}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages - 1 || loading || isBusy}
            onClick={() => setPage(page + 1)}
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}

      <Dialog open={!!pendingAction} onOpenChange={(open) => !open && setPendingAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Role Update</DialogTitle>
            <DialogDescription>{confirmDescription}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPendingAction(null)}
              disabled={isBusy}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmPendingAction}
              disabled={isBusy}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editTarget} onOpenChange={(open) => !open && closeEditDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User Info</DialogTitle>
            <DialogDescription>
              Update basic user profile fields. Username and email must be unique.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Username</p>
              <Input
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                placeholder="Username"
                disabled={savingEdit}
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium">Email</p>
              <Input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="user@example.com"
                disabled={savingEdit}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={closeEditDialog}
              disabled={savingEdit}
            >
              Cancel
            </Button>
            <Button
              onClick={submitEditUser}
              disabled={savingEdit}
            >
              {savingEdit ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
