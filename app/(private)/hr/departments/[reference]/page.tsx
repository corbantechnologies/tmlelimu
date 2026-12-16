"use client";

import { useState, use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { addHeadToDepartment, addStaffToDepartment, addSOPToDepartment } from "@/services/departments";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import { useFetchAuthSops } from "@/hooks/sops/actions";
import { Sops, SopsMinified, updateSops } from "@/services/sops";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import toast from "react-hot-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Building2,
  Users,
  Shield,
  Pencil,
  Check,
  Loader2,
  Files,
  Plus,
  Search,
  ChevronDown,
  MoreHorizontal,
  EyeOff,
  Eye,
  Settings2,
  X,
  UserPlus
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import SOPSTable from "@/components/sops/SOPSTable";
import UpdateSop from "@/forms/sops/UpdateSop";
import UpdateDepartment from "@/forms/departments/UpdateDepartment";
import { useFetchDepartment } from "@/hooks/departments/actions";

export default function DepartmentDetailsPage({ params }: { params: Promise<{ reference: string }> }) {
  const router = useRouter();
  const token = useAxiosAuth();
  const { reference } = use(params);

  const { data: department, isLoading: isLoadingDept, refetch: refetchDept } = useFetchDepartment(reference);
  const { data: employees, isLoading: isLoadingEmployees } = useFetchEmployees();

  // All SOPs for the selection dialog
  const { data: allSopsData } = useFetchAuthSops({
    page_size: 100
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [isAddingHead, setIsAddingHead] = useState(false);
  const [isAddingStaff, setIsAddingStaff] = useState(false);

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [isManageStaffOpen, setIsManageStaffOpen] = useState(false);
  const [staffSearch, setStaffSearch] = useState("");
  const [removingStaffId, setRemovingStaffId] = useState<string | null>(null);
  const [isAddSopOpen, setIsAddSopOpen] = useState(false);
  const [selectedHead, setSelectedHead] = useState<string>("");

  const [selectedSops, setSelectedSops] = useState<string[]>([]);
  const [isAddingSops, setIsAddingSops] = useState(false);
  const [addSearch, setAddSearch] = useState("");

  const [editingSop, setEditingSop] = useState<Sops | null>(null);
  const [togglingSop, setTogglingSop] = useState<Sops | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [removingSop, setRemovingSop] = useState<Sops | null>(null);
  const [isRemovingSop, setIsRemovingSop] = useState(false);

  const [selectedStaff, setSelectedStaff] = useState<string[]>([]);

  // Initialize selected staff when department data loads
  const handleAssignHead = async () => {
    if (!selectedHead) return;
    setIsAddingHead(true);
    try {
      await addHeadToDepartment(reference, { head: selectedHead }, token);
      toast.success("Department head updated successfully");
      refetchDept();
      setSelectedHead("");
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Failed to assign head");
    } finally {
      setIsAddingHead(false);
    }
  };

  const handleAddStaff = async () => {
    setIsAddingStaff(true);
    try {
      // Ensure existing staff are strings (emails) and combine with selectedStaff without duplicates
      const existingStaff = Array.isArray(department?.staff) 
        ? department.staff.map((s: any) => typeof s === 'string' ? s : s.email).filter(Boolean)
        : [];
      const updatedStaff = Array.from(new Set([...existingStaff, ...selectedStaff]));
      
      await addStaffToDepartment(reference, { staff: updatedStaff }, token);
      toast.success("Staff added successfully");
      setIsManageStaffOpen(false);
      setSelectedStaff([]);
      refetchDept();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Failed to add staff");
    } finally {
      setIsAddingStaff(false);
    }
  };

  const handleRemoveStaff = async (staffEmail: string) => {
    setRemovingStaffId(staffEmail);
    try {
      const newStaffList = department?.staff?.filter(email => email !== staffEmail) || [];
      await addStaffToDepartment(reference, { staff: newStaffList }, token);
      toast.success("Staff removed successfully");
      refetchDept();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Failed to remove staff");
    } finally {
      setRemovingStaffId(null);
    }
  };

  const handleToggleActiveSop = async () => {
    if (!togglingSop) return;
    setIsToggling(true);
    try {
      const formData = new FormData();
      formData.append("is_active", String(!togglingSop.is_active));

      await updateSops(togglingSop.reference, formData, token);
      toast.success(`SOP ${togglingSop.is_active ? 'deactivated' : 'activated'} successfully`);
      refetchDept();
    } catch (e) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      toast.error((e as any)?.response?.data?.detail || "Failed to update SOP status");
    } finally {
      setIsToggling(false);
      setTogglingSop(null);
    }
  };

  const handleAddSopsToDepartment = async () => {
    if (selectedSops.length === 0) return;
    setIsAddingSops(true);
    try {
      await addSOPToDepartment(reference, { sops: selectedSops }, token);
      toast.success("SOPs added to department successfully");
      setIsAddSopOpen(false);
      setSelectedSops([]);
      refetchDept();
    } catch (e) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      toast.error((e as any)?.response?.data?.detail || "Failed to add SOPs to department");
    } finally {
      setIsAddingSops(false);
    }
  };

  const confirmRemoveSop = async () => {
    if (!removingSop) return;
    setIsRemovingSop(true);
    try {
      const currentSopTitles = department?.sops_detail?.map(s => s.title) || [];
      const newSops = currentSopTitles.filter(title => title !== removingSop.title);
      await addSOPToDepartment(reference, { sops: newSops }, token);
      toast.success("SOP removed from department successfully");
      refetchDept();
    } catch (e: any) {
      toast.error(e.response?.data?.detail || "Failed to remove SOP");
    } finally {
      setIsRemovingSop(false);
      setRemovingSop(null);
    }
  };

  const availableSops = allSopsData?.results.filter(
    (sop) => !department?.sops_detail?.some(s => s.title === sop.title) &&
      sop.title.toLowerCase().includes(addSearch.toLowerCase())
  ) || [];

  const toggleStaff = (userReference: string) => {
    setSelectedStaff(prev =>
      prev.includes(userReference)
        ? prev.filter(ref => ref !== userReference)
        : [...prev, userReference]
    );
  };

  const handleAddStaffClick = () => {
    setSelectedStaff([]);
    setStaffSearch("");
    setIsManageStaffOpen(true);
  };
  
  const availableStaffToAdd = employees?.filter(
    emp => 
      !department?.staff?.includes(emp.email) && 
      emp.email !== department?.head && 
      !emp.is_manager &&
      (emp.first_name.toLowerCase().includes(staffSearch.toLowerCase()) || 
       emp.last_name.toLowerCase().includes(staffSearch.toLowerCase()) || 
       emp.email.toLowerCase().includes(staffSearch.toLowerCase()))
  ) || [];

  // Derived values — must be computed unconditionally before any early returns
  const filteredDeptSops = useMemo(() => {
    return (department?.sops_detail || [])
      .filter(sop => sop.title.toLowerCase().includes(search.toLowerCase()))
      .map(sop => ({
        ...sop,
        id: sop.reference,
        description: sop.description || "",
        updated_by: "",
        departments: [],
        categories: [],
      })) as unknown as Sops[];
  }, [department?.sops_detail, search]);

  const departmentStaff = useMemo(() => {
    return employees?.filter(emp => department?.staff?.includes(emp.email)) || [];
  }, [employees, department?.staff]);

  if (isLoadingDept || isLoadingEmployees) {
    return (
      <div className="p-8 mx-auto space-y-8">
        <Skeleton className="h-10 w-32 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Skeleton className="h-[400px] w-full lg:col-span-2 rounded" />
          <Skeleton className="h-[400px] w-full rounded" />
        </div>
      </div>
    );
  }

  if (!department) {
    return (
      <div className="p-8 mx-auto text-center space-y-4">
        <Building2 className="mx-auto h-12 w-12 text-stone-300" />
        <h2 className="text-lg font-semibold text-stone-700">Department Not Found</h2>
        <Button onClick={() => router.back()} variant="outline">Go Back</Button>
      </div>
    );
  }

  return (
    <div className="p-8 mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()} className="rounded">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-brand-700 uppercase tracking-tight">{department.name}</h1>
            <Badge variant="outline" className={department.is_active ? 'bg-brand-50 text-brand-700 border-brand-200 uppercase text-[10px] font-semibold px-2.5 py-0.5 rounded' : 'bg-red-50 text-red-700 border-red-200 uppercase text-[10px] font-semibold px-2.5 py-0.5 rounded'}>
              {department.is_active ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          {department.email && <p className="text-stone-500 font-medium">Department: {department.email}</p>}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="border-brand-700/20 text-brand-700 hover:bg-brand-50 rounded px-6 font-semibold"
            >
              Actions
              <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 p-1 rounded shadow-xl border-stone-200">
            <DropdownMenuItem onClick={() => setIsUpdateOpen(true)} className="cursor-pointer font-semibold py-2">
              <Pencil className="mr-2 h-4 w-4" />
              Edit Department
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setIsAddSopOpen(true)} className="cursor-pointer font-semibold py-2 text-brand-700 focus:text-brand-700 focus:bg-brand-50">
              <Plus className="mr-2 h-4 w-4" />
              Associate SOP
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Details and Staff Management */}
        <div className="lg:col-span-2 space-y-8">
          {/* Department Information */}
          <div className="bg-white rounded border border-stone-200 shadow-sm p-6 space-y-6">
            <h2 className="text-xl font-semibold text-stone-900 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-brand-700" />
              Department Information
            </h2>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-stone-500 mb-1">Description</h3>
                <p className="text-stone-900">{department.description || "No description provided."}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-stone-100">
                <div>
                  <h3 className="text-sm font-medium text-stone-500 mb-1">Department Code</h3>
                  <p className="text-stone-900 font-mono">{department.code || "N/A"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-stone-500 mb-1">Created At</h3>
                  <p className="text-stone-900">{new Date(department.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Staff Allocation */}
          <div className="bg-white rounded border border-stone-200 shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-stone-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-brand-700" />
                Staff Members ({department.staff?.length || 0})
              </h2>
              <Button
                onClick={handleAddStaffClick}
                className="bg-brand-700 hover:bg-brand-800 text-white rounded shadow-sm gap-2"
                size="sm"
              >
                <UserPlus className="h-4 w-4" />
                Add Staff
              </Button>
            </div>

            {/* Current Staff List */}
            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
              {employees?.filter(e => department.staff?.includes(e.email)).map(user => (
                <div key={user.reference} className="flex items-center justify-between p-3 rounded border border-stone-100 bg-stone-50/50 group hover:border-brand-700/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm">
                      {user.first_name?.[0]}{user.last_name?.[0]}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-stone-900">{user.first_name} {user.last_name}</p>
                      <p className="text-xs text-stone-500">{user.email}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveStaff(user.email)}
                    disabled={removingStaffId === user.email}
                    className="h-8 w-8 text-stone-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove staff"
                  >
                    {removingStaffId === user.email ? (
                      <Loader2 className="h-4 w-4 animate-spin text-red-500" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))}
              {(!department.staff || department.staff.length === 0) && (
                <div className="text-center p-6 border border-dashed rounded border-stone-200 text-stone-500">
                  No staff members currently assigned to this department.
                </div>
              )}
            </div>
          </div>

          {/* Associated SOPs Table Card */}
          <div className="bg-white rounded border border-stone-200 shadow-sm overflow-hidden min-h-[400px]">
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-stone-900 flex items-center gap-2">
                <Files className="h-5 w-5 text-brand-700" />
                Associated SOPs ({(department.sops_detail || []).length})
              </h2>
              <Button
                onClick={() => setIsAddSopOpen(true)}
                className="bg-brand-700 hover:bg-brand-800 text-white rounded shadow-sm gap-2"
                size="sm"
              >
                <Plus className="h-4 w-4" />
                Add SOP
              </Button>
            </div>

            <SOPSTable
              data={filteredDeptSops}
              isLoading={false}
              onEdit={setEditingSop}
              onToggle={setTogglingSop}
              onRemove={setRemovingSop}
              search={search}
              onSearch={setSearch}
              page={page}
              onPageChange={setPage}
              totalCount={filteredDeptSops.length}
              pageSize={pageSize}
              showReaders={true}
              departmentStaff={departmentStaff}
            />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Department Head Assignment */}
          <div className="bg-white rounded border border-stone-200 shadow-sm p-6 space-y-6">
            <h2 className="text-xl font-semibold text-stone-900 flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-600" />
              Department Head
            </h2>

            <div className="space-y-4">
              {department.head ? (
                <div className="p-4 rounded border border-amber-100 bg-amber-50/50 flex items-center gap-4">
                  <div className="h-10 w-10 rounded bg-amber-100 flex items-center justify-center text-amber-700 font-semibold">
                    H
                  </div>
                  <div>
                    <p className="font-semibold text-amber-900">Current Head</p>
                    <p className="text-sm text-amber-700/80 break-all">{department.head}</p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded border border-dashed border-stone-200 bg-stone-50 text-center text-sm text-stone-500">
                  No department head assigned
                </div>
              )}

              <div className="pt-4 border-t border-stone-100 space-y-3">
                <label className="text-sm font-medium text-stone-700">Assign New Head</label>
                <div className="flex flex-col gap-3">
                  <Select value={selectedHead} onValueChange={setSelectedHead}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an employee..." />
                    </SelectTrigger>
                    <SelectContent>
                      {employees?.filter(emp => emp.is_manager).map(emp => (
                        <SelectItem key={emp.reference} value={emp.email}>
                          {emp.first_name} {emp.last_name} ({emp.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={handleAssignHead}
                    disabled={!selectedHead || isAddingHead}
                    className="w-full"
                  >
                    {isAddingHead && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Assign
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Update Dialog */}
      <Dialog open={isUpdateOpen} onOpenChange={setIsUpdateOpen}>
        <DialogContent className="sm:max-w-[500px] rounded">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-brand-700">Edit Department Details</DialogTitle>
            <DialogDescription className="font-medium">
              Update general information for {department.name}.
            </DialogDescription>
          </DialogHeader>
          <UpdateDepartment
            department={department}
            onSuccess={() => { setIsUpdateOpen(false); refetchDept(); }}
            onCancel={() => setIsUpdateOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Associate SOP Dialog */}
      <Dialog open={isAddSopOpen} onOpenChange={setIsAddSopOpen}>
        <DialogContent className="sm:max-w-md rounded border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-brand-700">Add SOPs to {department.name}</DialogTitle>
            <DialogDescription className="font-medium">
              Select available SOPs to associate with this department.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="relative group">
              <Input
                placeholder="Filter available SOPs..."
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                className="pl-10 h-11 rounded border-stone-200 focus:border-brand-700 transition-all bg-stone-50 group-focus-within:bg-white"
              />
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 transition-colors group-focus-within:text-brand-700" />
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2 border border-stone-100 rounded p-4 bg-stone-50/50">
              {availableSops.length > 0 ? (
                availableSops.map((sop) => (
                  <div key={sop.id} className="flex items-center space-x-3 p-3 hover:bg-white rounded transition-all border border-transparent hover:border-stone-100 group shadow-sm hover:shadow-md">
                    <Checkbox
                      id={`sop-${sop.id}`}
                      checked={selectedSops.includes(sop.title)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedSops([...selectedSops, sop.title]);
                        } else {
                          setSelectedSops(selectedSops.filter(id => id !== sop.title));
                        }
                      }}
                      className="rounded border-stone-300 data-[state=checked]:bg-brand-700 data-[state=checked]:border-brand-700"
                    />
                    <Label
                      htmlFor={`sop-${sop.id}`}
                      className="text-sm font-semibold text-stone-700 leading-none cursor-pointer flex-1 py-1"
                    >
                      {sop.title}
                    </Label>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center space-y-2">
                  <Files className="mx-auto h-8 w-8 text-stone-300" />
                  <p className="text-stone-500 font-semibold text-sm">
                    {allSopsData ? "No matching available SOPs found." : "Loading availability..."}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setIsAddSopOpen(false)} className="rounded font-semibold">Cancel</Button>
            <Button
              onClick={handleAddSopsToDepartment}
              disabled={selectedSops.length === 0 || isAddingSops}
              className="bg-brand-700 hover:bg-brand-800 text-white rounded font-semibold px-8 shadow-lg shadow-brand-200/50"
            >
              {isAddingSops && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isAddingSops ? "Adding..." : `Add Selected (${selectedSops.length})`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage Staff Dialog */}
      <Dialog open={isManageStaffOpen} onOpenChange={setIsManageStaffOpen}>
        <DialogContent className="sm:max-w-md rounded border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-brand-700">Add Staff to {department.name}</DialogTitle>
            <DialogDescription className="font-medium">
              Select employees to add to this department.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="relative group">
              <Input
                placeholder="Search staff by name or email..."
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                className="pl-10 h-11 rounded border-stone-200 focus:border-brand-700 transition-all bg-stone-50 group-focus-within:bg-white"
              />
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 transition-colors group-focus-within:text-brand-700" />
            </div>

            <div className="max-h-[300px] overflow-y-auto space-y-1 border border-stone-100 rounded p-2 bg-stone-50/50">
              {availableStaffToAdd.length > 0 ? (
                availableStaffToAdd.map(user => (
                  <label key={user.reference} className="flex items-center gap-3 p-3 rounded hover:bg-white cursor-pointer transition-all border border-transparent hover:border-stone-100 group shadow-sm hover:shadow-md">
                    <Checkbox
                      checked={selectedStaff.includes(user.email)}
                      onCheckedChange={() => toggleStaff(user.email)}
                      className="rounded border-stone-300 data-[state=checked]:bg-brand-700 data-[state=checked]:border-brand-700"
                    />
                    <div>
                      <p className="font-medium text-sm text-stone-900 group-hover:text-brand-700 transition-colors">{user.first_name} {user.last_name}</p>
                      <p className="text-xs text-stone-500">{user.email}</p>
                    </div>
                  </label>
                ))
              ) : (
                <div className="py-8 text-center space-y-2">
                  <Users className="mx-auto h-8 w-8 text-stone-300" />
                  <p className="text-stone-500 font-semibold text-sm">
                    {employees ? "No available staff found." : "Loading staff..."}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setIsManageStaffOpen(false)} className="rounded font-semibold">Cancel</Button>
            <Button
              onClick={handleAddStaff}
              disabled={selectedStaff.length === 0 || isAddingStaff}
              className="bg-brand-700 hover:bg-brand-800 text-white rounded font-semibold px-8 shadow-lg shadow-brand-200/50"
            >
              {isAddingStaff && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isAddingStaff ? "Adding..." : `Add Selected (${selectedStaff.length})`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit SOP Dialog */}
      <Dialog open={!!editingSop} onOpenChange={(open) => !open && setEditingSop(null)}>
        <DialogContent className="sm:max-w-md rounded">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-brand-700">Edit SOP Details</DialogTitle>
            <DialogDescription className="font-medium">
              Update information for &quot;{editingSop?.title}&quot;
            </DialogDescription>
          </DialogHeader>
          {editingSop && (
            <UpdateSop
              sopData={editingSop}
              onSuccess={() => {
                setEditingSop(null);
                refetchDept();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Toggle SOP Confirmation Alert */}
      <AlertDialog open={!!togglingSop} onOpenChange={(open) => {
        if (!isToggling && !open) setTogglingSop(null);
      }}>
        <AlertDialogContent className="rounded border-none shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold text-stone-900">
              {togglingSop?.is_active ? "Deactivate SOP?" : "Activate SOP?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="font-medium">
              {togglingSop?.is_active
                ? "This will hide the SOP from employees, but it will remain accessible to HR administrators."
                : "This will make the SOP visible to all employees again."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={isToggling} className="rounded border-stone-200 font-semibold">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleActiveSop}
              disabled={isToggling}
              className={togglingSop?.is_active
                ? "bg-amber-600 hover:bg-amber-700 text-white rounded font-semibold px-8 shadow-lg shadow-amber-200/50"
                : "bg-brand-600 hover:bg-brand-700 text-white rounded font-semibold px-8 shadow-lg shadow-brand-200/50"}
            >
              {isToggling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isToggling ? "Updating..." : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove SOP Confirmation Alert */}
      <AlertDialog open={!!removingSop} onOpenChange={(open) => {
        if (!isRemovingSop && !open) setRemovingSop(null);
      }}>
        <AlertDialogContent className="rounded border-none shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-semibold text-stone-900">
              Remove SOP?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-medium">
              Are you sure you want to remove &quot;{removingSop?.title}&quot; from this department? The SOP will not be deleted from the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={isRemovingSop} className="rounded border-stone-200 font-semibold">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemoveSop}
              disabled={isRemovingSop}
              className="bg-red-600 hover:bg-red-700 text-white rounded font-semibold px-8 shadow-lg shadow-red-200/50"
            >
              {isRemovingSop && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isRemovingSop ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
