"use client";

import { useRouter } from "next/navigation";

import { useState } from "react";
import { PlusCircle, Search, Building2, ChevronRight, MoreHorizontal, Pencil, Eye, EyeOff } from "lucide-react";
import ConfirmActive, { type ActiveTarget } from "@/components/private/ConfirmActive";
import { useFetchDepartments } from "@/hooks/departments/actions";
import { Department, updateDepartment } from "@/services/departments";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import toast from "react-hot-toast";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import UpdateDepartment from "@/forms/departments/UpdateDepartment";

export default function DepartmentsPage() {
  const router = useRouter();
  const { data: departments, isLoading, refetch } = useFetchDepartments();
  const token = useAxiosAuth();

  const [searchTerm, setSearchTerm] = useState("");
  const [departmentToUpdate, setDepartmentToUpdate] = useState<Department | null>(null);
  const [toggling, setToggling] = useState<ActiveTarget | null>(null);

  const filteredDepartments = departments?.filter(dept =>
    dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (dept.unit_detail?.name ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (dept.email && dept.email.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-brand-100 rounded">
            <Building2 className="w-8 h-8 text-brand-700" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-stone-900">Departments</h1>
            <p className="mt-1 text-sm text-stone-600">Departments, their heads and staff, and the SOPs assigned to them</p>
          </div>
        </div>

        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <Input
              placeholder="Search departments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 rounded bg-white"
            />
          </div>

          <Button
            onClick={() => router.push("/hr/departments/new")}
            className="bg-brand-700 hover:bg-brand-700/90 text-white rounded px-4 whitespace-nowrap"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Department
          </Button>
        </div>
      </div>

      <div className="bg-white rounded border border-stone-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <Table>
              <TableHeader className="bg-stone-50/50">
                <TableRow>
                  <TableHead className="pl-6 w-[25%]">Name</TableHead>
                  <TableHead className="w-[20%]">Unit</TableHead>
                  <TableHead className="w-[10%]">Status</TableHead>
                  <TableHead className="w-[15%]">Head</TableHead>
                  <TableHead className="w-[10%]">Staff Count</TableHead>
                  <TableHead className="w-[10%] text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDepartments.length > 0 ? (
                  filteredDepartments.map((dept) => (
                    <TableRow key={dept.id} className="group hover:bg-stone-50/50 cursor-pointer">
                      <TableCell className="pl-6 font-medium text-stone-900 border-r md:border-none border-stone-100">
                        <Link href={`/hr/departments/${dept.reference}`} className="hover:underline flex items-center">
                          {dept.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-stone-600">
                        {dept.unit_detail ? (
                          <span>
                            {dept.unit_detail.name}
                            <span className="text-stone-400"> · {dept.unit_detail.area.name}</span>
                          </span>
                        ) : (
                          <span className="text-stone-400 italic">No unit</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={dept.is_active ? 'bg-brand-50 text-brand-700 border-brand-200' : 'bg-red-50 text-red-700 border-red-200'}>
                          {dept.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-stone-600">
                        {dept.head || <span className="text-stone-400 italic">Unassigned</span>}
                      </TableCell>
                      <TableCell className="text-stone-600">
                        <Badge variant="secondary" className="bg-stone-100">
                          {dept.staff?.length || 0} Members
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/hr/departments/${dept.reference}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-stone-400 opacity-0 group-hover:opacity-100 transition-opacity">
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </Link>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem asChild>
                                <Link href={`/hr/departments/${dept.reference}`} className="cursor-pointer w-full">
                                  View Details
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => router.push(`/hr/departments/${dept.reference}/edit`)} className="cursor-pointer">
                                <Pencil className="mr-2 h-4 w-4" /> Edit Department
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() =>
                                  setToggling({
                                    name: dept.name,
                                    isActive: dept.is_active,
                                    description: dept.is_active
                                      ? "Its SOPs stop reaching its staff, but the staff keep their accounts. You can reactivate it later."
                                      : "Its SOPs reach its staff again.",
                                    save: (is_active) => updateDepartment(dept.reference, { is_active }, token),
                                  })
                                }
                                className={dept.is_active ? "text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer" : "cursor-pointer"}
                              >
                                {dept.is_active ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
                                {dept.is_active ? "Deactivate" : "Reactivate"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center text-stone-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Building2 className="h-8 w-8 text-stone-300" />
                        <p>{searchTerm ? "No departments found matching your search." : "No departments have been added yet."}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>


      <ConfirmActive target={toggling} onClose={() => setToggling(null)} />
    </div>
  );
}