import {
  Pencil,
  EyeOff,
  Eye,
  MoreHorizontal,
  Settings2,
  Search,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Users,
  ExternalLink,
  Award,
  FileText,
  Video,
  Headphones,
} from "lucide-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Sops, SopsMinified } from "@/services/sops";
import { StaffMinified } from "@/services/accounts";
import SOPReadersModal from "@/components/sops/SOPReadersModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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

interface SOPSTableProps<T extends Sops | SopsMinified> {
  data: T[] | undefined;
  isLoading: boolean;
  onEdit?: (sop: T) => void;
  onToggle?: (sop: T) => void;
  onRemove?: (sop: T) => void;
  onMarkAsRead?: (sop: T) => Promise<void>;
  readFilter?: "all" | "read" | "unread";
  onReadFilterChange?: (val: "all" | "read" | "unread") => void;
  showReaders?: boolean;
  departmentStaff?: StaffMinified[];
  search: string;
  onSearch: (value: string) => void;
  page: number;
  onPageChange: (page: number) => void;
  totalCount: number;
  pageSize: number;
  detailBasePath?: string;
}

function getSopFormats(sop: Sops | SopsMinified) {
  const activeAssets = (sop.assets || []).filter((a) => a.is_active);
  const types = Array.from(new Set(activeAssets.map((a) => a.asset_type)));
  if (types.length === 0 && sop.file) {
    return ["pdf"];
  }
  return types;
}

export default function SOPSTable<T extends Sops | SopsMinified>({
  data,
  isLoading,
  onEdit,
  onToggle,
  onRemove,
  onMarkAsRead,
  readFilter,
  onReadFilterChange,
  showReaders,
  departmentStaff,
  search,
  onSearch,
  page,
  onPageChange,
  totalCount,
  pageSize,
  detailBasePath,
}: SOPSTableProps<T>) {
  const [localSearch, setLocalSearch] = useState(search);
  const [viewingReaders, setViewingReaders] = useState<T | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(localSearch);
    }, 500);
    return () => clearTimeout(timer);
  }, [localSearch, onSearch]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-stone-200 px-3 py-2">
        <Search className="w-4 h-4 text-stone-400 shrink-0" />
        <Input
          placeholder="Search SOPs by title..."
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          className="border-none shadow-none focus-visible:ring-0 text-sm p-0 h-auto bg-transparent placeholder:text-stone-400 flex-1"
        />
        {onReadFilterChange && (
          <div className="flex items-center gap-1 ml-auto shrink-0 bg-stone-100 p-0.5 rounded-md border border-stone-200">
            <button
              onClick={() => {
                onReadFilterChange("all");
                onPageChange(1);
              }}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                readFilter === "all"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              }`}
            >
              All
            </button>
            <button
              onClick={() => {
                onReadFilterChange("unread");
                onPageChange(1);
              }}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                readFilter === "unread"
                  ? "bg-white text-amber-700 shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              }`}
            >
              Unread
            </button>
            <button
              onClick={() => {
                onReadFilterChange("read");
                onPageChange(1);
              }}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                readFilter === "read"
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              }`}
            >
              Read
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="p-4 space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full rounded" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-stone-50/50">
              <TableRow className="hover:bg-transparent border-stone-100">
                <TableHead className="w-[50%] h-8 px-3 py-1 font-medium text-stone-500">
                  Title
                </TableHead>
                <TableHead className="h-8 px-3 py-1 font-medium text-stone-500 text-center">
                  Status
                </TableHead>
                {onEdit || onToggle || onRemove || onMarkAsRead ? (
                  <TableHead className="text-right h-8 px-3 py-1 font-medium text-stone-500">
                    Actions
                  </TableHead>
                ) : (
                  <TableHead className="text-right h-8 px-3 py-1 font-medium text-stone-500">
                    Progress
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data && data.length > 0 ? (
                data.map((sop: T) => {
                  const formats = getSopFormats(sop);
                  const pct =
                    sop.progress?.completion_percent ??
                    sop.progress?.max_scroll_percent ??
                    0;
                  const firstAssetUrl =
                    sop.file ||
                    (sop.assets || []).find((a) => a.is_active)?.file ||
                    "";

                  return (
                    <TableRow
                      key={sop.reference}
                      className="group border-stone-100 hover:bg-stone-50/50 transition-colors"
                    >
                      <TableCell className="px-3 py-2 align-top">
                        <div className="text-sm font-medium text-brand-700 leading-tight mb-1">
                          {detailBasePath ? (
                            <Link
                              href={`${detailBasePath}/${sop.reference}`}
                              className="hover:text-amber-600 hover:underline transition-colors flex items-center gap-1 group/link"
                            >
                              {sop.title}
                              <ExternalLink className="w-3 h-3 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                            </Link>
                          ) : (
                            sop.title
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-stone-400 font-semibold uppercase tracking-wide bg-stone-50 px-1.5 py-0.5 rounded border border-stone-100 inline-block">
                            {sop.code}
                          </span>
                          {formats.map((fmt) => (
                            <span
                              key={fmt}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border bg-white text-stone-600 border-stone-200"
                            >
                              {fmt === "video" ? (
                                <Video className="w-3 h-3 text-blue-600" />
                              ) : fmt === "audio" ? (
                                <Headphones className="w-3 h-3 text-amber-600" />
                              ) : (
                                <FileText className="w-3 h-3 text-brand-700" />
                              )}
                              {fmt}
                            </span>
                          ))}
                          {"audience_label" in sop && sop.audience_label && (
                            <span
                              className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-100 truncate max-w-[220px]"
                              title={`For: ${sop.audience_label}`}
                            >
                              {sop.audience_label}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-2 text-center align-top">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={
                              sop.is_active
                                ? "bg-brand-50 text-brand-700 border-brand-200 px-2.5 py-0.5 rounded text-[11px] font-semibold"
                                : "bg-red-50 text-red-700 border-red-200 px-2.5 py-0.5 rounded text-[11px] font-semibold"
                            }
                          >
                            {sop.is_active ? "ACTIVE" : "INACTIVE"}
                          </Badge>
                          {showReaders && sop.read_by && (
                            <div
                              className="flex items-center -space-x-2 cursor-pointer hover:scale-105 transition-transform bg-stone-50 border border-stone-100 rounded-full px-1.5 py-0.5"
                              onClick={() => setViewingReaders(sop)}
                              title="View Readers"
                            >
                              {sop.read_by.length === 0 && (
                                <div className="text-[11px] text-stone-400 font-semibold uppercase tracking-wide px-1">
                                  0 Reads
                                </div>
                              )}
                              {sop.read_by.slice(0, 3).map((staff, i) => (
                                <div
                                  key={staff.reference}
                                  className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 border border-white flex items-center justify-center text-[8px] font-semibold z-10 relative shadow-sm"
                                  style={{ zIndex: 10 - i }}
                                  title={`${staff.first_name} ${staff.last_name}`}
                                >
                                  {staff.first_name?.[0] || "U"}
                                </div>
                              ))}
                              {sop.read_by.length > 3 && (
                                <div className="w-5 h-5 rounded-full bg-stone-200 text-stone-600 border border-white flex items-center justify-center text-[8px] font-semibold z-0 relative shadow-sm">
                                  +{sop.read_by.length - 3}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-2 text-right align-top">
                        <div className="flex items-center justify-end gap-2">
                          {detailBasePath &&
                            (sop.progress?.status === "Completed" ? (
                              <div className="flex items-center gap-2">
                                <div className="w-28 flex flex-col gap-1 justify-center select-none text-left">
                                  <div className="flex justify-between items-center text-[11px] text-brand-700 font-semibold leading-none mb-0.5">
                                    <span>Completed</span>
                                    <span>100%</span>
                                  </div>
                                  <div className="w-full bg-brand-100 rounded-full h-1.5 overflow-hidden">
                                    <div
                                      className="bg-brand-600 h-1.5 rounded-full"
                                      style={{ width: "100%" }}
                                    />
                                  </div>
                                </div>
                                {sop.progress?.badge_reference && (
                                  <span
                                    className="h-8 w-8 bg-amber-50 text-amber-700 border border-amber-200 rounded flex items-center justify-center shrink-0"
                                    title={`Badge Earned${
                                      sop.progress.badge_code
                                        ? ` (${sop.progress.badge_code})`
                                        : ""
                                    }`}
                                  >
                                    <Award className="w-4 h-4" />
                                  </span>
                                )}
                              </div>
                            ) : sop.progress?.status === "Reading" ? (
                              <div className="w-28 flex flex-col gap-1 justify-center select-none text-left">
                                <div className="flex justify-between items-center text-[11px] text-brand-700 font-semibold leading-none mb-0.5">
                                  <span>In Progress</span>
                                  <span>{pct}%</span>
                                </div>
                                <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="bg-brand-600 h-1.5 rounded-full transition-all duration-300"
                                    style={{
                                      width: `${Math.min(100, Math.max(0, pct))}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="w-28 flex flex-col gap-1 justify-center select-none text-left">
                                <div className="flex justify-between items-center text-[11px] text-amber-700 font-semibold leading-none mb-0.5">
                                  <span>Pending</span>
                                  <span>0%</span>
                                </div>
                                <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="bg-amber-500 h-1.5 rounded-full"
                                    style={{ width: "0%" }}
                                  />
                                </div>
                              </div>
                            ))}

                          {(onEdit || onToggle || onRemove) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  className="h-7 w-7 p-0 rounded hover:bg-stone-100 transition-colors"
                                >
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontal className="h-4 w-4 text-stone-500" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-48 p-1 rounded shadow-sm border-stone-200"
                              >
                                {onEdit && (
                                  <DropdownMenuItem
                                    onClick={() => onEdit(sop)}
                                    className="cursor-pointer font-medium text-stone-700"
                                  >
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit details
                                  </DropdownMenuItem>
                                )}
                                {showReaders && (
                                  <DropdownMenuItem
                                    onClick={() => setViewingReaders(sop)}
                                    className="cursor-pointer font-medium text-brand-700"
                                  >
                                    <Users className="mr-2 h-4 w-4" />
                                    View Readers
                                  </DropdownMenuItem>
                                )}
                                {!onMarkAsRead && firstAssetUrl && (
                                  <a
                                    href={firstAssetUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    <DropdownMenuItem className="cursor-pointer font-medium text-brand-700">
                                      <Settings2 className="mr-2 h-4 w-4" />
                                      Open Primary File
                                    </DropdownMenuItem>
                                  </a>
                                )}
                                {onToggle && (
                                  <DropdownMenuItem
                                    onClick={() => onToggle(sop)}
                                    className={
                                      sop.is_active
                                        ? "text-amber-600 focus:bg-amber-50 focus:text-amber-600 cursor-pointer font-medium"
                                        : "text-brand-600 focus:bg-brand-50 focus:text-brand-600 cursor-pointer font-medium"
                                    }
                                  >
                                    {sop.is_active ? (
                                      <EyeOff className="mr-2 h-4 w-4" />
                                    ) : (
                                      <Eye className="mr-2 h-4 w-4" />
                                    )}
                                    {sop.is_active ? "Deactivate" : "Activate"}
                                  </DropdownMenuItem>
                                )}
                                {onRemove && (
                                  <DropdownMenuItem
                                    onClick={() => onRemove(sop)}
                                    className="text-red-600 focus:bg-red-50 focus:text-red-600 cursor-pointer font-medium"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Remove
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="py-4 text-center text-sm text-stone-500"
                  >
                    No Standard Operating Procedures found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="flex items-center justify-between min-h-9 px-3 py-1.5 border-t border-stone-100 bg-stone-50/50">
        <p className="text-xs text-stone-500 font-medium whitespace-nowrap">
          Showing{" "}
          <span className="text-brand-700">{data?.length || 0}</span> of{" "}
          <span className="text-brand-700">{totalCount}</span> SOPs
        </p>
        {totalPages > 1 && <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || isLoading}
            className="h-7 w-7 p-0 rounded text-stone-500 border-stone-200"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center justify-center h-7 px-2.5 rounded border border-stone-200 bg-white text-xs font-semibold text-brand-700">
            Page {page} of {totalPages || 1}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages || isLoading}
            className="h-7 w-7 p-0 rounded text-stone-500 border-stone-200"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>}
      </div>

      {showReaders && viewingReaders && (
        <SOPReadersModal
          isOpen={!!viewingReaders}
          onClose={() => setViewingReaders(null)}
          sop={viewingReaders}
          departmentStaff={departmentStaff}
        />
      )}
    </div>
  );
}
