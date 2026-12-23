"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOutToLogin } from "@/lib/signOutToLogin";
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronDown,
  FileText,
  LogOut,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
  Network,
} from "lucide-react";
import { usePlaces } from "@/hooks/reports/actions";
import type { PlaceNode } from "@/services/reports";
import { cn } from "@/lib/utils";
import { useMyAccess } from "@/hooks/roles/actions";
import type { Workspace } from "@/services/roles";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Any one of these permissions shows the item. Leave it out to always show it. */
  needs?: string[];
  /** Only for people who see figures for at least one place. */
  needsPlaces?: boolean;
  /** Other pages this item stands for. */
  also?: string[];
};

export type SessionUser = {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  is_hr?: boolean;
  is_manager?: boolean;
  is_employee?: boolean;
  is_hod?: boolean;
  is_trainer?: boolean;
  is_superuser?: boolean;
  workspace?: Workspace;
  permissions?: string[];
  roles?: { name: string; reference: string }[];
};

export type PortalRole = Workspace;

/** Which portal a user lands in. The API works it out from their roles. */
export function portalRoleOf(user?: SessionUser | null): PortalRole {
  if (user?.workspace) return user.workspace;
  // Sessions from before roles were configurable only carry these flags.
  if (user?.is_hr || user?.is_superuser) return "hr";
  if (user?.is_manager) return "manager";
  return "employee";
}

// Wider portals can open narrower ones, never the other way round.
const RANK: Record<PortalRole, number> = { employee: 0, manager: 1, hr: 2 };

const ROLE_LABEL: Record<PortalRole, string> = {
  hr: "HR",
  manager: "Manager",
  employee: "Employee",
};

const MY_SOPS: NavItem = { href: "/employee/dashboard", label: "My SOPs", icon: BookOpen, also: ["/employee/sops"] };
const MY_BADGES: NavItem = { href: "/employee/badges", label: "Badges", icon: Award };
const REPORTS: NavItem = { href: "/reports", label: "Reports", icon: BarChart3, needsPlaces: true };

/** What the first item is called: people who run one place see it by its kind. */
function placesLabel(places: PlaceNode[]) {
  if (places.length !== 1) return "My places";
  return { group: "Places", area: "My area", unit: "My unit", department: "My department" }[places[0].level];
}

function navFor(role: PortalRole, places: PlaceNode[]): NavItem[] {
  if (role === "hr") {
    return [
      { href: "/places", label: "Places", icon: Network, needsPlaces: true, also: ["/hr/organisation", "/hr/departments"] },
      { href: "/hr/sops", label: "SOPs", icon: FileText, needs: ["content.manage", "content.view_all"] },
      { href: "/hr/employees", label: "People", icon: Users, needs: ["people.manage", "roles.manage"] },
      { href: "/hr/badges", label: "Badges", icon: Award },
      { href: "/hr/roles", label: "Roles", icon: ShieldCheck, needs: ["roles.manage"] },
      REPORTS,
    ];
  }
  return [
    { href: "/places", label: placesLabel(places), icon: Network, needsPlaces: true },
    ...(role === "manager" ? [{ href: "/manager/team-sops", label: "SOPs", icon: Briefcase, also: ["/manager/sops"] }] : []),
    MY_SOPS,
    MY_BADGES,
    REPORTS,
  ];
}

const isUnder = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function QuickJump({ items }: { items: NavItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const results = items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden items-center gap-2 rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm text-stone-500 hover:bg-stone-100 sm:flex"
      >
        <Search className="h-4 w-4" aria-hidden />
        <span>Jump to…</span>
        <kbd className="ml-4 rounded border border-stone-200 bg-white px-1.5 text-[11px] font-medium text-stone-400">Ctrl K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Jump to a page"
        className="rounded p-1.5 text-stone-600 hover:bg-stone-100 sm:hidden"
      >
        <Search className="h-5 w-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-24">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-stone-900/30" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md overflow-hidden rounded-lg border border-stone-200 bg-white shadow-xl">
            <div className="flex items-center gap-2 border-b border-stone-200 px-3">
              <Search className="h-4 w-4 text-stone-400" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && results[0]) {
                    router.push(results[0].href);
                    setOpen(false);
                  }
                }}
                placeholder="Search pages"
                className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-stone-400"
              />
            </div>
            <ul className="max-h-72 overflow-y-auto p-1">
              {results.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-stone-700 hover:bg-stone-100"
                  >
                    <Icon className="h-4 w-4 text-stone-400" aria-hidden /> {label}
                  </Link>
                </li>
              ))}
              {results.length === 0 && <li className="px-3 py-4 text-center text-sm text-stone-500">No pages match.</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

function UserMenu({ user, role }: { user?: SessionUser | null; role: PortalRole }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Tamarind user";
  const initials =
    ((user?.first_name?.[0] ?? "") + (user?.last_name?.[0] ?? "")).toUpperCase() || "U";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-stone-100"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-xs font-semibold text-white">
          {initials}
        </span>
        <span className="hidden text-left md:block">
          <span className="block max-w-40 truncate text-sm font-medium leading-tight text-stone-800">{name}</span>
          <span className="block max-w-40 truncate text-xs leading-tight text-stone-500">{user?.roles?.map((r) => r.name).join(", ") || ROLE_LABEL[role]}</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-stone-400 md:block" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-1 w-60 rounded-md border border-stone-200 bg-white p-1 shadow-lg">
          <div className="border-b border-stone-100 px-3 py-2">
            <p className="truncate text-sm font-medium text-stone-900">{name}</p>
            <p className="truncate text-xs text-stone-500">{user?.email}</p>
          </div>
          <Link
            href={`/${role}/profile`}
            onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-stone-700 hover:bg-stone-100"
          >
            <UserRound className="h-4 w-4 text-stone-400" aria-hidden /> My profile
          </Link>
          {/* HR's menu bar has no room for these; everyone else has them there. */}
          {role === "hr" && (
            <Link
              href={MY_SOPS.href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-stone-700 hover:bg-stone-100"
            >
              <BookOpen className="h-4 w-4 text-stone-400" aria-hidden /> SOPs I have to read
            </Link>
          )}
          <button
            type="button"
            onClick={() => signOutToLogin()}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" aria-hidden /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function PortalShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { data: access, isLoading: accessLoading, error: accessError } = useMyAccess();
  // The session keeps the roles from sign-in; `access` has the current ones.
  const user = { ...(session?.user as SessionUser | undefined), ...access };
  const role = portalRoleOf(user);
  const pathname = usePathname();
  const { data: places } = usePlaces();

  const area = pathname.split("/")[1];
  const needed: PortalRole = area === "hr" || area === "manager" ? area : "employee";
  const signedIn = status === "authenticated" && !!(session?.user as { token?: string } | undefined)?.token;
  const allowed = RANK[role] >= RANK[needed];
  // The API no longer accepts this sign-in, for example after the account was deactivated.
  const rejected = (accessError as { response?: { status?: number } } | null)?.response?.status === 401;

  useEffect(() => {
    if (status === "loading") return;
    if (!signedIn || rejected) signOutToLogin();
    else if (!allowed && !accessLoading) router.replace("/home");
  }, [status, signedIn, rejected, allowed, accessLoading, role, router]);

  const permissions = user.permissions;
  const items = navFor(role, places ?? []).filter(
    (i) =>
      (!i.needs || !permissions || i.needs.some((p) => permissions.includes(p))) &&
      (!i.needsPlaces || (places?.length ?? 0) > 0),
  );
  const activeHref = items.find((i) => [i.href, ...(i.also ?? [])].some((href) => isUnder(pathname, href)))?.href;

  if (!signedIn || rejected || !allowed) {
    return <div className="min-h-screen bg-background" aria-busy="true" />;
  }

  // On a phone, up to five items sit in a bar along the bottom, in reach of a
  // thumb. HR has more, so theirs stay in a row under the header that scrolls.
  const bottomBar = items.length <= 5;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white px-3 sm:px-5 print:hidden">
        <div className="flex min-h-13 flex-wrap items-center gap-x-6">
          <Link href="/home" className="flex h-13 shrink-0 items-center gap-2.5">
            <Image src="/logo2.png" alt="The Tamarind Group" width={54} height={34} className="h-8 w-auto object-contain" />
            <span className="text-base font-semibold text-brand-700">Elimu</span>
          </Link>
          <nav
            aria-label="Main"
            className={cn(
              "order-last -mx-3 w-[calc(100%+1.5rem)] overflow-x-auto border-t border-stone-100 px-1 sm:mx-0 sm:w-full md:order-none md:block md:w-auto md:border-0 md:px-0",
              bottomBar && "hidden",
            )}
          >
            <ul className="flex">
              {items.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={href === activeHref ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center whitespace-nowrap border-b-2 px-3 text-sm md:h-13",
                      href === activeHref
                        ? "border-brand-700 font-semibold text-brand-700"
                        : "border-transparent font-medium text-stone-600 hover:text-stone-900",
                    )}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <QuickJump items={items} />
            <UserMenu user={user} role={role} />
          </div>
        </div>
      </header>

      <div className={cn("min-w-0 flex-1 px-3 py-5 sm:px-4 sm:py-4 lg:px-8", bottomBar && "pb-24 md:pb-4")}>{children}</div>

      {bottomBar && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white md:hidden print:hidden">
          <ul className="flex">
            {items.map(({ href, label, icon: Icon }) => (
              <li key={href} className="min-w-0 flex-1">
                <Link
                  href={href}
                  aria-current={href === activeHref ? "page" : undefined}
                  className={cn(
                    "flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium",
                    href === activeHref ? "text-brand-700" : "text-stone-600",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                  <span className="max-w-full truncate px-0.5">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
