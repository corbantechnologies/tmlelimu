"use client";

import { PageHeader, StatCard } from "@/components/private/PageHeader";
import { useState } from "react";
import { useFetchAccount } from "@/hooks/accounts/actions";
import { 
  Building2, 
  FileText, 
  Users, 
  Download, 
  ExternalLink,
  User as UserIcon,
  Mail,
  ShieldCheck,
  TrendingUp,
  Search,
  ChevronRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import SOPSTable from "@/components/sops/SOPSTable";
import { useFetchAssignedSops } from "@/hooks/sops/actions";
import { createSOPReadRecord } from "@/services/sopsreadrecords";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import toast from "react-hot-toast";
import { SopsMinified } from "@/services/sops";

export default function EmployeeDashboard() {
  const headers = useAxiosAuth();
  const { data: employee, isLoading: isLoadingEmployee, refetch: refetchAccount } = useFetchAccount();
  const { data: assignedSops, refetch: refetchAssigned } = useFetchAssignedSops();
  const [sopSearch, setSopSearch] = useState("");
  const [sopReadFilter, setSopReadFilter] = useState<'all' | 'read' | 'unread'>('all');
  const [sopPage, setSopPage] = useState(1);
  const pageSize = 5;

  if (isLoadingEmployee) {
    return (
      <div className="w-full space-y-4">
        <div className="space-y-4">
          <Skeleton className="h-10 w-64 rounded" />
          <Skeleton className="h-4 w-96 rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-96 rounded" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-64 rounded" />
            <Skeleton className="h-64 rounded" />
          </div>
        </div>
      </div>
    );
  }

  const department = employee?.departments?.[0];
  const sops = assignedSops ?? [];
  const unitName = department?.unit_detail?.name;
  const team = department?.staff || [];
  const userInitial = employee?.first_name?.[0] || "U";

  const filteredSops = sops.filter((s: any) => {
    const matchesSearch = s.title.toLowerCase().includes(sopSearch.toLowerCase()) ||
                          s.code.toLowerCase().includes(sopSearch.toLowerCase());
    const matchesRead = sopReadFilter === 'all' ? true : 
                        sopReadFilter === 'read' ? s.has_read : !s.has_read;
    return matchesSearch && matchesRead;
  });

  const paginatedSops = filteredSops.slice((sopPage - 1) * pageSize, sopPage * pageSize);

  const handleMarkAsRead = async (sop: SopsMinified) => {
    try {
      await createSOPReadRecord(headers, { sop: sop.title });
      toast.success("SOP marked as read successfully!");
      refetchAccount();
      refetchAssigned();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || "Failed to mark SOP as read.");
    }
  };

  return (
    <div className="w-full space-y-4">
      <PageHeader
        title={`Welcome back, ${employee?.first_name ?? ""}`}
        description={department ? `${department.name}${unitName ? ` · ${unitName}` : ""}${employee?.payroll_no ? ` · payroll no. ${employee.payroll_no}` : ""}` : "You haven't been added to a department yet. Ask HR to add you."}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Department" icon={Building2} value={<span className="text-lg">{department?.name || "Not assigned"}</span>} />
        <StatCard label="Assigned SOPs" icon={FileText} value={sops.length} />
        <StatCard label="Completed" icon={ShieldCheck} tone="green" value={`${sops.filter((s: any) => s.has_read).length} of ${sops.length}`} />
        <StatCard label="Team members" icon={Users} tone="amber" value={team.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* SOP Oversight Section */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-700" />
              Your SOPs
            </h2>
          </div>

          <Card className="gap-0 overflow-hidden rounded-lg border-stone-200 bg-white py-0 shadow-sm">
            <SOPSTable
              data={paginatedSops}
              isLoading={false}
              search={sopSearch}
              onSearch={(val) => {
                setSopSearch(val);
                setSopPage(1);
              }}
              page={sopPage}
              onPageChange={setSopPage}
              totalCount={filteredSops.length}
              pageSize={pageSize}
              onMarkAsRead={handleMarkAsRead}
              readFilter={sopReadFilter}
              onReadFilterChange={setSopReadFilter}
              detailBasePath="/employee/sops"
            />
          </Card>
        </div>

        {/* Sidebar Sections */}
        <div className="space-y-5">
          {/* Department Profile */}
          <Card className="border-stone-100 shadow-sm rounded-lg overflow-hidden bg-white">
            <CardHeader className="bg-brand-700 text-white px-4 py-4">
              <div className="w-9 h-9 bg-white/10 rounded flex items-center justify-center mb-3 backdrop-blur-md border border-white/10">
                <Building2 className="w-5 h-5 text-brand-100" />
              </div>
              <CardTitle className="text-base font-semibold leading-tight">
                {department?.name || "Department Info"}
              </CardTitle>
              <CardDescription className="text-brand-100/60 font-medium text-xs mt-1">
                {unitName ? `${unitName} · ${department?.unit_detail?.area.name}` : "Your department"}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-4 py-4 space-y-4">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide">Mission Statement</p>
                <p className="text-sm text-stone-600 leading-relaxed italic">
                  &quot;{department?.description || "Dedicated to operational excellence and organizational growth."}&quot;
                </p>
              </div>
              
              <div className="pt-6 border-t border-stone-100 space-y-4">
                <div className="flex items-center gap-4 text-sm">
                  <div className="w-10 h-10 bg-stone-50 rounded flex items-center justify-center border border-stone-100">
                    <Mail className="w-4 h-4 text-stone-400" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide">Support Contact</span>
                    <span className="text-stone-900 font-medium truncate max-w-[150px]">{department?.email || "N/A"}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm">
                  <div className="w-10 h-10 bg-amber-50 rounded flex items-center justify-center border border-amber-100/30">
                    <UserIcon className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wide">Department Head</span>
                    <span className="text-stone-900 font-semibold">{department?.head || "N/A"}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Team Members List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2 uppercase tracking-wide">
                <Users className="w-4 h-4 text-amber-600" />
                Team Members
              </h3>
              <Badge className="bg-stone-100 text-stone-500 border-none font-semibold text-[11px] rounded">
                {team.length}
              </Badge>
            </div>
            <div className="space-y-3">
              {team.slice(0, 8).map((member: any) => (
                <div 
                  key={member.reference} 
                  className="flex items-center gap-3 p-3 bg-white border border-stone-100 rounded hover:border-brand-100 transition-all group"
                >
                  <div className="w-9 h-9 bg-stone-50 text-stone-500 group-hover:bg-brand-700 group-hover:text-white rounded flex items-center justify-center font-semibold text-xs transition-all border border-stone-100">
                    {member.first_name?.[0] || "U"}
                  </div>
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-xs font-semibold text-stone-900 truncate group-hover:text-brand-700 transition-colors">
                      {member.first_name} {member.last_name}
                    </span>
                    <span className="text-[11px] font-medium text-stone-400 truncate mt-0.5 uppercase tracking-tighter">
                      {member.reference}
                    </span>
                  </div>
                </div>
              ))}
              {team.length > 8 && (
                <p className="text-[11px] text-center text-stone-400 font-semibold uppercase tracking-wide pt-2">
                  + {team.length - 8} more members
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}