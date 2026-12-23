"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Gift, Plus } from "lucide-react";

import { useFetchSOPBadges } from "@/hooks/sopbadges/actions";
import { useFetchBadges } from "@/hooks/badges/actions";
import { revokeSOPBadge } from "@/services/sopbadges";
import { deleteBadge } from "@/services/badges";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PlaceHeader, PlainTable, longDate, plural } from "@/components/places/parts";
import { cn } from "@/lib/utils";

const PAGE = 50;

function Badges() {
  const router = useRouter();
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  const tab = useSearchParams().get("tab") === "types" ? "types" : "awarded";
  const [kind, setKind] = useState<"all" | "sop_completion" | "custom">("all");
  const [shown, setShown] = useState(PAGE);
  const [removing, setRemoving] = useState<string | null>(null);

  const { data: awarded, isError } = useFetchSOPBadges({ user: "all" });
  const { data: types, isError: typesError } = useFetchBadges();

  const remove = async (reference: string, action: () => Promise<unknown>, queryKey: string, done: string) => {
    setRemoving(reference);
    try {
      await action();
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      toast.success(done);
    } catch (error) {
      const detail = (error as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      toast.error(detail || "That didn't work. Try again.");
    } finally {
      setRemoving(null);
    }
  };

  if (isError || typesError) return <p className="text-sm text-stone-600">The badges couldn&apos;t be loaded. Refresh the page to try again.</p>;
  if (!awarded || !types) return <Skeleton className="h-64 w-full rounded-lg" />;

  const custom = awarded.filter((b) => b.badge.badge_type === "custom").length;
  const rows = kind === "all" ? awarded : awarded.filter((b) => b.badge.badge_type === kind);

  return (
    <div className="space-y-5">
      <PlaceHeader
        title="Badges"
        facts={`${awarded.length - custom} earned by finishing SOPs, ${custom} awarded by HR.`}
        actions={
          <>
            <Button variant="outline" className="h-9 rounded-md px-3.5" onClick={() => router.push("/hr/badges/new")}>
              <Plus aria-hidden /> New badge
            </Button>
            <Button className="h-9 rounded-md px-3.5" onClick={() => router.push("/hr/badges/award")}>
              <Gift aria-hidden /> Award badge
            </Button>
          </>
        }
      />
      <nav aria-label="Badges" className="flex gap-5 border-b border-stone-200">
        {[
          { id: "awarded", label: "Awarded" },
          { id: "types", label: "Kinds of badge" },
        ].map((t) => (
          <Link
            key={t.id}
            href={`/hr/badges?tab=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            className={cn(
              "border-b-2 py-2 text-sm",
              t.id === tab
                ? "border-brand-700 font-semibold text-brand-700"
                : "border-transparent font-medium text-stone-600 hover:text-stone-900",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "awarded" ? (
        <>
          <label className="flex items-center gap-2.5 text-sm font-medium text-stone-900">
            Show
            <select
              value={kind}
              onChange={(e) => {
                setKind(e.target.value as typeof kind);
                setShown(PAGE);
              }}
              className="h-9 rounded-md border border-stone-300 bg-white px-2.5 text-sm font-normal"
            >
              <option value="all">All badges</option>
              <option value="sop_completion">For finishing an SOP</option>
              <option value="custom">Awarded by HR</option>
            </select>
          </label>
          <PlainTable
            label="Awarded badges"
            columns={[
              { label: "Staff" },
              { label: "Badge" },
              { label: "For" },
              { label: "Date", cellClassName: "whitespace-nowrap" },
              { label: "Code" },
              { label: "Revoke", align: "right", hideLabel: true },
            ]}
            empty="No badges yet."
            rows={rows.slice(0, shown).map((b) => ({
              key: b.reference,
              cells: [
                <span key="n">
                  {b.user.first_name} {b.user.last_name}
                  <span className="block text-[13px] font-normal text-stone-600">{b.user.email}</span>
                </span>,
                b.badge.name,
                b.sop?.title ?? b.reason,
                longDate(b.awarded_at),
                b.code,
                b.badge.badge_type === "custom" && (
                  <Button
                    key="r"
                    variant="outline"
                    className="h-9 rounded-md px-3.5"
                    disabled={removing === b.reference}
                    onClick={() => remove(b.reference, () => revokeSOPBadge(b.reference, headers), "sopbadges", "Badge revoked.")}
                  >
                    Revoke
                  </Button>
                ),
              ],
            }))}
          />
          {rows.length > shown && (
            <Button variant="outline" className="h-9 rounded-md px-3.5" onClick={() => setShown(shown + PAGE)}>
              Show {Math.min(PAGE, rows.length - shown)} more of {plural(rows.length, "badge")}
            </Button>
          )}
        </>
      ) : (
        <PlainTable
          label="Kinds of badge"
          columns={[
            { label: "Badge" },
            { label: "Description" },
            { label: "Given" },
            { label: "Code" },
            { label: "Deactivate", align: "right", hideLabel: true },
          ]}
          empty="No badges yet."
          rows={types.map((t) => ({
            key: t.reference,
            cells: [
              t.name,
              t.description,
              t.badge_type === "sop_completion" ? "When someone finishes an SOP" : t.is_active ? "By HR" : "No longer given",
              t.code,
              t.badge_type === "custom" && t.is_active && (
                <Button
                  key="d"
                  variant="outline"
                  className="h-9 rounded-md px-3.5"
                  disabled={removing === t.reference}
                  onClick={() => remove(t.reference, () => deleteBadge(t.reference, headers), "badges", "Badge deactivated.")}
                >
                  Deactivate
                </Button>
              ),
            ],
          }))}
        />
      )}
    </div>
  );
}

/** HR's view of every badge. Staff see their own in MyBadges. */
export default function BadgesView() {
  return (
    <Suspense>
      <Badges />
    </Suspense>
  );
}
