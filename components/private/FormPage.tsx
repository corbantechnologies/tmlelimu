"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";

/** Go back to where the user came from, or to `fallback` on a fresh tab. */
export function useGoBack(fallback: string) {
  const router = useRouter();
  return () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallback);
    }
  };
}

export default function FormPage({
  title,
  description,
  backHref,
  backLabel = "Back",
  loading = false,
  wide = false,
  children,
}: {
  title: string;
  description?: string;
  backHref: string;
  backLabel?: string;
  loading?: boolean;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full space-y-6">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>
        <h1 className="mt-2 text-xl font-semibold text-stone-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-stone-600">{description}</p>}
      </div>
      <div
        className={`rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-8 ${
          wide ? "max-w-5xl" : "max-w-3xl"
        }`}
      >
        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-stone-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
