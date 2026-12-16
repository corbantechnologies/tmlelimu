"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Calendar,
  Sparkles,
  ShieldCheck,
  Star,
  Trophy,
  Flame,
  PlusCircle,
  Gift,
  Trash2,
  BookOpen,
} from "lucide-react";

import { useFetchSOPBadges } from "@/hooks/sopbadges/actions";
import { useFetchBadges } from "@/hooks/badges/actions";
import { revokeSOPBadge } from "@/services/sopbadges";
import { deleteBadge } from "@/services/badges";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import CreateBadge from "@/forms/badges/CreateBadge";
import AwardBadge from "@/forms/badges/AwardBadge";

function renderBadgeIcon(icon: string, className = "w-6 h-6") {
  switch (icon) {
    case "sparkles":
      return <Sparkles className={className} />;
    case "shield":
      return <ShieldCheck className={className} />;
    case "star":
      return <Star className={className} />;
    case "trophy":
      return <Trophy className={className} />;
    case "flame":
      return <Flame className={className} />;
    default:
      return <Award className={className} />;
  }
}

const COLOR_STYLES: Record<
  string,
  { iconBg: string; borderHover: string; pill: string }
> = {
  emerald: {
    iconBg: "bg-brand-50 text-brand-700 border-brand-100",
    borderHover: "hover:border-brand-200",
    pill: "bg-brand-50 text-brand-700 border-brand-200",
  },
  amber: {
    iconBg: "bg-amber-50 text-amber-600 border-amber-100",
    borderHover: "hover:border-amber-200",
    pill: "bg-amber-50 text-amber-700 border-amber-200",
  },
  blue: {
    iconBg: "bg-blue-50 text-blue-600 border-blue-100",
    borderHover: "hover:border-blue-200",
    pill: "bg-blue-50 text-blue-700 border-blue-200",
  },
  purple: {
    iconBg: "bg-purple-50 text-purple-600 border-purple-100",
    borderHover: "hover:border-purple-200",
    pill: "bg-purple-50 text-purple-700 border-purple-200",
  },
  rose: {
    iconBg: "bg-rose-50 text-rose-600 border-rose-100",
    borderHover: "hover:border-rose-200",
    pill: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export default function BadgesView({
  isHR = false,
}: {
  isHR?: boolean;
}) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();

  const [filterType, setFilterType] = useState<
    "all" | "sop_completion" | "custom"
  >("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isAwardOpen, setIsAwardOpen] = useState(false);

  const { data: sopBadges, isLoading } = useFetchSOPBadges(
    isHR ? { user: "all" } : undefined
  );
  const { data: catalogBadges, isLoading: isCatalogLoading } = useFetchBadges();

  const badgeList = sopBadges || [];

  const filteredBadges = useMemo(() => {
    if (filterType === "all") return badgeList;
    return badgeList.filter((item) => item.badge.badge_type === filterType);
  }, [badgeList, filterType]);

  const completionCount = useMemo(
    () =>
      badgeList.filter((b) => b.badge.badge_type === "sop_completion").length,
    [badgeList]
  );

  const customCount = useMemo(
    () => badgeList.filter((b) => b.badge.badge_type === "custom").length,
    [badgeList]
  );

  const latestBadgeDate =
    badgeList.length > 0
      ? new Date(
          Math.max(...badgeList.map((b) => new Date(b.awarded_at).getTime()))
        ).toLocaleDateString(undefined, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "No badges yet";

  const handleRevokeAwarded = async (reference: string) => {
    try {
      await revokeSOPBadge(reference, headers);
      queryClient.invalidateQueries({ queryKey: ["sopbadges"] });
      toast.success("Custom badge revoked");
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Failed to revoke badge");
    }
  };

  const handleDeactivateCatalogBadge = async (reference: string) => {
    try {
      await deleteBadge(reference, headers);
      queryClient.invalidateQueries({ queryKey: ["badges"] });
      toast.success("Badge deactivated");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail || "Failed to deactivate badge"
      );
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 w-full space-y-8 animate-in fade-in duration-500">
        <div className="space-y-3">
          <Skeleton className="h-8 w-64 rounded" />
          <Skeleton className="h-4 w-96 rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-24 rounded" />
          <Skeleton className="h-24 rounded" />
          <Skeleton className="h-24 rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-amber-50 text-amber-700 border border-amber-100 font-semibold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded">
              Recognition
            </Badge>
            <span className="text-stone-300">•</span>
            <span className="text-xs font-semibold text-stone-400 uppercase tracking-widest">
              Achievements
            </span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-brand-700">
            {isHR ? "Organization Badges" : "My Badges"}
          </h1>
          <p className="text-sm text-stone-500 font-medium max-w-2xl mt-1">
            {isHR
              ? "Review SOP completion badges across staff, create custom recognition badges, and reward team contributions."
              : "Badges earned automatically by completing assigned SOPs as well as custom recognition badges awarded by HR."}
          </p>
        </div>

        {isHR && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setIsCreateOpen(true)}
              className="border-stone-200 text-stone-700 hover:text-brand-700"
            >
              <PlusCircle className="w-4 h-4 mr-2" />
              Create Custom Badge
            </Button>
            <Button
              onClick={() => setIsAwardOpen(true)}
              className="bg-brand-700 hover:bg-brand-800 text-white"
            >
              <Gift className="w-4 h-4 mr-2" />
              Award Badge
            </Button>
          </div>
        )}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-stone-200 rounded p-4 shadow-sm flex items-center gap-3.5">
          <div className="p-2.5 rounded bg-brand-50 text-brand-700">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest leading-none">
              SOP Completions
            </p>
            <h3 className="text-lg font-semibold text-stone-800 mt-1">
              {completionCount} Earned
            </h3>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded p-4 shadow-sm flex items-center gap-3.5">
          <div className="p-2.5 rounded bg-amber-50 text-amber-600">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest leading-none">
              Custom Recognition
            </p>
            <h3 className="text-lg font-semibold text-stone-800 mt-1">
              {customCount} Awarded
            </h3>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded p-4 shadow-sm flex items-center gap-3.5">
          <div className="p-2.5 rounded bg-stone-100 text-stone-700">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest leading-none">
              Latest Awarded
            </p>
            <h3 className="text-lg font-semibold text-stone-800 mt-1">
              {latestBadgeDate}
            </h3>
          </div>
        </div>
      </div>

      <Tabs defaultValue="earned" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {isHR ? (
            <TabsList>
              <TabsTrigger value="earned">Awarded Badges ({badgeList.length})</TabsTrigger>
              <TabsTrigger value="catalog">
                Badge Catalog ({(catalogBadges || []).length})
              </TabsTrigger>
            </TabsList>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-1 bg-stone-200/50 p-1 rounded border border-stone-200/50 self-start">
            {(
              [
                { id: "all", label: "All" },
                { id: "sop_completion", label: "SOP Completions" },
                { id: "custom", label: "Custom" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setFilterType(opt.id)}
                className={`px-3 py-1.5 rounded text-[10px] font-semibold uppercase tracking-wider transition-all ${
                  filterType === opt.id
                    ? "bg-white text-stone-900 shadow-sm"
                    : "text-stone-500 hover:text-stone-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <TabsContent value="earned">
          {filteredBadges.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBadges.map((item) => {
                const style =
                  COLOR_STYLES[item.badge.color] || COLOR_STYLES.emerald;
                const isCustom = item.badge.badge_type === "custom";
                return (
                  <Card
                    key={item.id}
                    className={`border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden bg-white rounded ${style.borderHover}`}
                  >
                    <div className="p-5 flex-1 flex flex-col gap-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className={`p-3 rounded-xl border ${style.iconBg}`}>
                          {renderBadgeIcon(item.badge.icon)}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={`px-2 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider ${style.pill}`}
                          >
                            {isCustom ? "Custom Recognition" : "SOP Completed"}
                          </Badge>
                          {isHR && isCustom && (
                            <button
                              onClick={() => handleRevokeAwarded(item.reference)}
                              className="p-1 text-stone-400 hover:text-red-600 transition-colors"
                              title="Revoke custom badge"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-sm font-semibold text-stone-900">
                          {item.badge.name}
                        </h3>
                        {isHR && (
                          <p className="text-xs font-medium text-brand-700">
                            {item.user.first_name} {item.user.last_name} (
                            {item.user.email})
                          </p>
                        )}
                        {item.sop && (
                          <p className="text-xs font-medium text-stone-700 flex items-center gap-1.5 pt-0.5">
                            <BookOpen className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span className="truncate">{item.sop.title}</span>
                          </p>
                        )}
                      </div>

                      <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed flex-1">
                        {item.reason ||
                          item.badge.description ||
                          "Awarded for SOP mastery."}
                      </p>

                      <div className="pt-3 border-t border-stone-100 flex flex-col gap-1 text-[10px] text-stone-400 font-semibold uppercase tracking-wider">
                        <div className="flex justify-between items-center">
                          <span>Awarded</span>
                          <span className="text-stone-600 font-medium">
                            {new Date(item.awarded_at).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Badge Code</span>
                          <span className="text-stone-600 font-mono font-medium">
                            {item.code}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="bg-stone-50/50 border-2 border-dashed border-stone-200 rounded p-16 text-center space-y-4 max-w-3xl mx-auto">
              <div className="w-16 h-16 bg-white rounded shadow-sm border border-stone-100 flex items-center justify-center text-stone-400 mx-auto">
                <Award className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-stone-900">
                  No Badges Yet
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Complete any assigned SOP (PDF, video, or audio) to earn your
                  first completion badge.
                </p>
              </div>
            </div>
          )}
        </TabsContent>

        {isHR && (
          <TabsContent value="catalog">
            {isCatalogLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-36 rounded" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(catalogBadges || []).map((b) => {
                  const style = COLOR_STYLES[b.color] || COLOR_STYLES.emerald;
                  return (
                    <Card
                      key={b.reference}
                      className="border border-stone-200 p-5 bg-white rounded flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className={`p-2.5 rounded-xl border ${style.iconBg}`}>
                          {renderBadgeIcon(b.icon, "w-5 h-5")}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="text-[9px] uppercase tracking-wider"
                          >
                            {b.badge_type === "sop_completion"
                              ? "System"
                              : b.is_active
                              ? "Custom"
                              : "Inactive"}
                          </Badge>
                          {b.badge_type === "custom" && b.is_active && (
                            <button
                              onClick={() =>
                                handleDeactivateCatalogBadge(b.reference)
                              }
                              className="p-1 text-stone-400 hover:text-red-600"
                              title="Deactivate badge"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold text-stone-900">
                          {b.name}
                        </h4>
                        <p className="text-xs text-stone-500">
                          {b.description || "No description"}
                        </p>
                      </div>
                      <p className="text-[10px] font-mono text-stone-400 uppercase">
                        {b.code}
                      </p>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>

      {isHR && (
        <>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogContent className="sm:max-w-lg rounded">
              <DialogHeader>
                <DialogTitle className="text-brand-700">
                  Create Custom Badge
                </DialogTitle>
                <DialogDescription>
                  Define a new recognition badge that HR can award to staff.
                </DialogDescription>
              </DialogHeader>
              <CreateBadge onSuccess={() => setIsCreateOpen(false)} />
            </DialogContent>
          </Dialog>

          <Dialog open={isAwardOpen} onOpenChange={setIsAwardOpen}>
            <DialogContent className="sm:max-w-lg rounded">
              <DialogHeader>
                <DialogTitle className="text-brand-700">
                  Award Badge to Employee
                </DialogTitle>
                <DialogDescription>
                  Recognize an employee with a custom badge, optionally linked to an SOP.
                </DialogDescription>
              </DialogHeader>
              <AwardBadge onSuccess={() => setIsAwardOpen(false)} />
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
