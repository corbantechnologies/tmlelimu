"use client";

import { Award } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PlaceHeader, Section, longDate, plural } from "@/components/places/parts";
import { useFetchSOPBadges } from "@/hooks/sopbadges/actions";
import { useFetchAssignedSops } from "@/hooks/sops/actions";
import { cn } from "@/lib/utils";

function BadgeRow({ title, detail, earned }: { title: string; detail: string; earned?: boolean }) {
  return (
    <li className="flex items-center gap-3.5 border-b border-stone-200 py-3">
      <span
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
          earned ? "bg-brand-700 text-white" : "bg-stone-100 text-stone-600",
        )}
      >
        <Award className="h-6 w-6" aria-hidden />
      </span>
      <div className="min-w-0">
        <h3 className="text-base font-medium text-stone-900">{title}</h3>
        <p className="text-sm text-stone-600">{detail}</p>
      </div>
    </li>
  );
}

/** The signed-in person's badges: one for each SOP they finish, plus any HR awards. */
export default function MyBadges() {
  const { data: badges, isError } = useFetchSOPBadges();
  const { data: sops, isError: sopsError } = useFetchAssignedSops();

  if (isError || sopsError) return <p className="text-sm text-stone-600">Your badges couldn&apos;t be loaded. Refresh the page to try again.</p>;
  if (!badges || !sops) return <Skeleton className="mx-auto h-64 w-full max-w-5xl rounded-lg" />;

  const left = sops.filter((s) => !s.has_read);
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PlaceHeader
        title={badges.length === 0 ? "You have no badges yet" : `You have earned ${plural(badges.length, "badge")}`}
        facts="You get a badge for each SOP you finish. HR can also award badges."
      />
      {badges.length > 0 && (
        <Section title="Earned">
          <ul className="border-t border-stone-300">
            {badges.map((b) => (
              <BadgeRow
                key={b.reference}
                earned
                title={b.badge.badge_type === "sop_completion" && b.sop ? b.sop.title : b.badge.name}
                detail={
                  (b.badge.badge_type === "sop_completion" ? "Earned " : "Awarded by HR on ") +
                  longDate(b.awarded_at) +
                  (b.badge.badge_type === "custom" && b.reason ? `: ${b.reason}` : "")
                }
              />
            ))}
          </ul>
        </Section>
      )}
      {left.length > 0 && (
        <Section title="Still to earn">
          <ul className="border-t border-stone-300">
            {left.map((s) => (
              <BadgeRow
                key={s.reference}
                title={s.title}
                detail={s.progress?.status === "Reading" ? `${s.progress.completion_percent ?? 0}% done` : "Not started"}
              />
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
