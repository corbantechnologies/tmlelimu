"use client";

import { useRouter } from "next/navigation";

import { useState } from "react";
import { MoreHorizontal, ShieldCheck, PlusCircle, KeyRound, UserCheck, UserX } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import AssignRoles from "@/forms/roles/AssignRoles";
import { useMyAccess } from "@/hooks/roles/actions";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import ConfirmActive, { type ActiveTarget } from "@/components/private/ConfirmActive";
import { User, updateUserByHR, resetMemberPassword } from "@/services/accounts";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import toast from "react-hot-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CreateHR from "@/forms/accounts/CreateHR";
import CreateEmployee from "@/forms/accounts/CreateEmployee";
import CreateEmployeesBulk from "@/forms/accounts/CreateEmployeesBulk";
import CreateEmployeeBulkUpload from "@/forms/accounts/CreateEmployeesBulkUpload";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";

export default function EmployeeManagementPage() {
  const router = useRouter();
  const { data: employeesData, isLoading, refetch } = useFetchEmployees();

  const [searchTerm, setSearchTerm] = useState("");
  const [toggling, setToggling] = useState<ActiveTarget | null>(null);
  const [rolesUser, setRolesUser] = useState<User | null>(null);
  const queryClient = useQueryClient();
  const { data: access } = useMyAccess();
  const canManageRoles = access?.permissions.includes("roles.manage");
  const [isToggling, setIsToggling] = useState(false);

  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [resetPasswordForm, setResetPasswordForm] = useState({ password: '', password_confirmation: '' });

  const [isCreateHROpen, setIsCreateHROpen] = useState(false);
  const [isCreateEmployeeOpen, setIsCreateEmployeeOpen] = useState(false);
  const [isCreateBulkEmployeeOpen, setIsCreateBulkEmployeeOpen] = useState(false);
  const [isCreateBulkUploadOpen, setIsCreateBulkUploadOpen] = useState(false);

  const headers = useAxiosAuth();

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordUser) return;

    if (resetPasswordForm.password !== resetPasswordForm.password_confirmation) {
      toast.error("Passwords do not match");
      return;
    }

    if (resetPasswordForm.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setIsToggling(true);
    try {
      await resetMemberPassword(resetPasswordUser.reference, resetPasswordForm, headers);
      toast.success(`Password reset successfully for ${resetPasswordUser.first_name}`);
      setResetPasswordUser(null);
      setResetPasswordForm({ password: '', password_confirmation: '' });
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Failed to reset password");
    } finally {
      setIsToggling(false);
    }
  };

  const filteredEmployees = employeesData?.filter((emp) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      emp.first_name?.toLowerCase().includes(searchLower) ||
      emp.last_name?.toLowerCase().includes(searchLower) ||
      emp.email?.toLowerCase().includes(searchLower) ||
      emp.payroll_no?.toLowerCase().includes(searchLower)
    );
  }) || [];

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-semibold text-stone-900">Employees</h1>
          <p className="mt-1 text-sm text-stone-600">Everyone with an Elimu account, and the roles they hold</p>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <Input
            placeholder="Search name, email, or payroll no..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rounded bg-white md:w-72 p-2"
          />

                <Dialog open={isCreateBulkUploadOpen} onOpenChange={setIsCreateBulkUploadOpen}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button className="bg-brand-700 hover:bg-brand-700/90 text-white rounded px-5">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Actions
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => router.push("/hr/employees/new")} className="cursor-pointer">
                        Create Single Employee
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => router.push("/hr/employees/bulk")} className="cursor-pointer">
                        Bulk Create Employees (Manual form)
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setIsCreateBulkUploadOpen(true)} className="cursor-pointer">
                        Bulk Create Employees (CSV upload)
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => router.push("/hr/employees/new-hr")} className="cursor-pointer">
                        Create HR Account
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                      <DialogTitle>Upload Employees via CSV</DialogTitle>
                      <DialogDescription>
                        Upload a CSV file containing employee details. Ensure it matches the required format.
                      </DialogDescription>
                    </DialogHeader>
                    <CreateEmployeeBulkUpload
                      onSuccess={() => { setIsCreateBulkUploadOpen(false); refetch(); }}
                      onCancel={() => setIsCreateBulkUploadOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
        </div>
      </div>

      <div className="bg-white rounded border border-stone-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-12 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-stone-50">
                <TableRow>
                  <TableHead className="w-[15%]">Name</TableHead>
                  <TableHead className="w-[20%]">Email</TableHead>
                  <TableHead className="w-[10%]">Payroll No</TableHead>
                  <TableHead className="w-[40%]">Active Roles</TableHead>
                  <TableHead className="w-[15%] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.length > 0 ? (
                  filteredEmployees.map((user: User) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-stone-900">
                        {user.first_name} {user.last_name}
                      </TableCell>
                      <TableCell className="text-stone-500">
                        {user.email}
                      </TableCell>
                      <TableCell className="text-stone-500">
                        {user.payroll_no || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          {!user.is_active && <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Inactive</Badge>}
                          {user.is_superuser && <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-200 border-none">Superuser</Badge>}
                          {user.roles.map((r) => (
                            <Badge key={r.reference} className="bg-brand-100 text-brand-700 hover:bg-brand-200 border-none">{r.name}</Badge>
                          ))}
                          {!user.is_superuser && user.roles.length === 0 && (
                            <span className="text-xs text-stone-400 italic">No roles assigned</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {canManageRoles && (
                              <DropdownMenuItem onClick={() => setRolesUser(user)} className="cursor-pointer font-medium">
                                <ShieldCheck className="mr-2 h-4 w-4 text-brand-500" />
                                Change roles
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => setResetPasswordUser(user)}
                              className="cursor-pointer font-medium text-amber-600"
                            >
                              <KeyRound className="mr-2 h-4 w-4 text-amber-600" />
                              Reset Password
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                setToggling({
                                  name: `${user.first_name} ${user.last_name}`,
                                  isActive: user.is_active,
                                  description: user.is_active
                                    ? "They're signed out and can't sign in. Their reading history and badges are kept. You can reactivate them later."
                                    : "They can sign in again with their old password.",
                                  save: (is_active) => updateUserByHR(user.reference, { is_active }, headers),
                                })
                              }
                              className={`cursor-pointer font-medium ${user.is_active ? "text-red-600" : ""}`}
                            >
                              {user.is_active ? <UserX className="mr-2 h-4 w-4 text-red-600" /> : <UserCheck className="mr-2 h-4 w-4" />}
                              {user.is_active ? "Deactivate" : "Reactivate"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-stone-500">
                      {searchTerm ? "No employees matched your search." : "No employees found in the system."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <ConfirmActive target={toggling} onClose={() => setToggling(null)} />

      {/* Roles */}
      <Dialog open={!!rolesUser} onOpenChange={(open) => !open && setRolesUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{rolesUser?.first_name} {rolesUser?.last_name}&apos;s roles</DialogTitle>
            <DialogDescription>They can do everything their ticked roles allow.</DialogDescription>
          </DialogHeader>
          {rolesUser && (
            <AssignRoles
              user={rolesUser}
              onSuccess={() => { setRolesUser(null); queryClient.invalidateQueries(); }}
              onCancel={() => setRolesUser(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetPasswordUser} onOpenChange={(open) => {
        if (!isToggling && !open) {
          setResetPasswordUser(null);
          setResetPasswordForm({ password: '', password_confirmation: '' });
        }
      }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Set a new password for {resetPasswordUser?.first_name} {resetPasswordUser?.last_name}. They will be able to log in immediately with this new password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">New Password</label>
              <Input
                type="password"
                required
                value={resetPasswordForm.password}
                onChange={(e) => setResetPasswordForm({ ...resetPasswordForm, password: e.target.value })}
                disabled={isToggling}
                placeholder="Enter new password"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Confirm Password</label>
              <Input
                type="password"
                required
                value={resetPasswordForm.password_confirmation}
                onChange={(e) => setResetPasswordForm({ ...resetPasswordForm, password_confirmation: e.target.value })}
                disabled={isToggling}
                placeholder="Confirm new password"
              />
            </div>
            <div className="pt-4 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResetPasswordUser(null);
                  setResetPasswordForm({ password: '', password_confirmation: '' });
                }}
                disabled={isToggling}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isToggling} className="bg-amber-600 hover:bg-amber-700 text-white">
                {isToggling ? "Resetting..." : "Reset Password"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}