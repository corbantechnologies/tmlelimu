import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The compact card used on detail pages: a slim title row, then content only as tall as it needs. */
export default function Panel({
  title,
  count,
  action,
  children,
  className,
}: {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-lg border border-stone-200 bg-white shadow-xs", className)}>
      <header className="flex min-h-10 items-center justify-between gap-3 border-b border-stone-100 px-3 py-1.5">
        <h2 className="text-sm font-semibold text-stone-900">
          {title}
          {count !== undefined && <span className="ml-1.5 font-normal text-stone-500">{count}</span>}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
