import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

/** Page title row used by every portal page: title, one-line description, actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="break-words text-lg font-semibold text-stone-900">{title}</h1>
        {description && <p className="mt-0.5 max-w-2xl text-sm text-stone-600">{description}</p>}
      </div>
      {actions && <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
    </div>
  );
}

/** Small figure card for the top of dashboards. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "brand" | "green" | "amber" | "red" | "stone";
}) {
  const toneClass = {
    brand: "bg-brand-50 text-brand-700",
    green: "bg-green-50 text-green-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-600",
    stone: "bg-stone-100 text-stone-600",
  }[tone];
  return (
    <div className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs text-stone-500">{label}</p>
        {Icon && (
          <span className={cn("rounded p-1", toneClass)}>
            <Icon className="h-3.5 w-3.5" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-1 break-words text-lg font-semibold tabular-nums text-stone-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}
