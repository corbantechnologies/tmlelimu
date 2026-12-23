"use client";

import { PageHeader, StatCard } from "@/components/private/PageHeader";
import { useState } from "react";
import { useFetchAccount } from "@/hooks/accounts/actions";
import { Building2, FileText, Users, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
        <Skeleton className="h-96 rounded" />
      </div>
    );
  }

  const department = employee?.departments?.[0];
  const sops = assignedSops ?? [];
  const unitName = department?.unit_detail?.name;
  const team = department?.staff || [];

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

      <div>
        {/* SOP Oversight Section */}
        <div className="space-y-4">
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
      </div>
    </div>
  );
}