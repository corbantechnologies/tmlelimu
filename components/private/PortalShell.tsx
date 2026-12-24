"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOutToLogin } from "@/lib/signOutToLogin";
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { usePlaces } from "@/hooks/reports/actions";
import { flattenPlaces, placeHref } from "@/lib/places";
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
  /** How far to set it in, for a place inside the one above. */
  depth?: number;
};

type NavSection = { section: string | null; items: NavItem[] };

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

const REPORTS: NavItem = { href: "/reports", label: "Reports", icon: BarChart3, needsPlaces: true };
const MY_LEARNING: NavSection = {
  section: "My learning",
  items: [
    { href: "/employee/dashboard", label: "My SOPs", icon: BookOpen },
    { href: "/employee/badges", label: "My badges", icon: Award },
  ],
};

const PLACE_ICON = { group: LayoutDashboard, area: MapPin, unit: Network, department: Building2 };
// Past this many places, the menu lists only the top ones.
const MAX_PLACES = 12;

/** The menu, section by section. */
function navFor(role: PortalRole, places: PlaceNode[]): NavSection[] {
  const overview: NavItem = { href: "/places", label: "Overview", icon: LayoutDashboard, needsPlaces: true };
  if (role === "hr") {
    return [
      { section: null, items: [overview, REPORTS] },
      {
        section: "Library",
        items: [
          { href: "/hr/sops", label: "SOPs", icon: FileText, needs: ["content.manage", "content.view_all"] },
          { href: "/hr/badges", label: "Badges", icon: Award },
        ],
      },
      {
        section: "People",
        items: [
          { href: "/hr/organisation", label: "Organisation", icon: Network, needs: ["organisation.manage"] },
          { href: "/hr/departments", label: "Departments", icon: Building2, needs: ["organisation.manage", "departments.manage_own"] },
          { href: "/hr/employees", label: "Employees", icon: Users, needs: ["people.manage", "roles.manage"] },
          { href: "/hr/roles", label: "Roles", icon: ShieldCheck, needs: ["roles.manage"] },
        ],
      },
      MY_LEARNING,
    ];
  }
  const everything = places.some((p) => p.level === "group");
  const all = flattenPlaces(places);
  const listed = all.length > MAX_PLACES ? all.filter((r) => r.depth === 0) : all;
  const team: NavItem[] = role === "manager" ? [{ href: "/manager/team-sops", label: "Team SOPs", icon: Briefcase }] : [];
  return [
    everything
      ? { section: null, items: [overview] }
      : {
          section: "My team",
          items: listed.map(({ node, depth }) => ({
            href: placeHref(node.key),
            label: node.name,
            icon: PLACE_ICON[node.level],
            depth,
          })),
        },
    { section: everything ? null : "Manage", items: [...team, REPORTS] },
    MY_LEARNING,
  ];
}

/** The menu item the current page belongs to. */
function activeItem(items: NavItem[], pathname: string, at: string | null) {
  const has = (href: string) => items.find((i) => i.href === href);
  if (pathname === "/places") {
    const exact = at ? has(placeHref(at)) : has("/places");
    return (exact ?? has("/hr/organisation") ?? has("/places") ?? items.find((i) => i.href.startsWith("/places")))?.href;
  }
  // A department's own page is reached through Organisation.
  if (/^\/hr\/departments\/(?!new$)/.test(pathname) && has("/hr/organisation")) return "/hr/organisation";
  if (pathname.startsWith("/employee/sops")) return "/employee/dashboard";
  if (pathname.startsWith("/manager/sops")) return "/manager/team-sops";
  return items
    .map((i) => i.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

function SideNav({ sections, onNavigate }: { sections: NavSection[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const at = useSearchParams().get("at");
  const activeHref = activeItem(sections.flatMap((s) => s.items), pathname, at);
  return (
    <nav aria-label="Main" className="space-y-4 p-3">
      {sections.map((section) => (
        <div key={section.section ?? section.items[0].href} className="space-y-0.5">
          {section.section && <p className="px-3 pb-1 text-[13px] font-medium text-stone-600">{section.section}</p>}
          {section.items.map(({ href, label, icon: Icon, depth = 0 }) => (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={href === activeHref ? "page" : undefined}
              style={{ paddingLeft: 12 + depth * 16 }}
              className={cn(
                "flex min-h-10 items-center gap-2.5 rounded-md pr-3 text-sm md:min-h-9",
                href === activeHref ? "bg-brand-50 font-semibold text-brand-700" : "text-stone-700 hover:bg-stone-100 hover:text-stone-900",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{label}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

// Whether the sidebar is closed is remembered on this device.
const SIDEBAR_KEY = "elimu-sidebar-hidden";
const sidebarListeners = new Set<() => void>();
function readSidebarHidden() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}
function setSidebarHidden(hidden: boolean) {
  try {
    localStorage.setItem(SIDEBAR_KEY, hidden ? "1" : "0");
  } catch {
    /* private window */
  }
  sidebarListeners.forEach((l) => l());
}
function subscribeSidebar(listener: () => void) {
  sidebarListeners.add(listener);
  return () => {
    sidebarListeners.delete(listener);
  };
}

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
        <span>Search pages and places</span>
        <kbd className="ml-4 rounded border border-stone-200 bg-white px-1.5 text-[11px] font-medium text-stone-400">Ctrl K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search pages and places"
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
                placeholder="SOPs, Reports, GKC…"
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
              {results.length === 0 && <li className="px-3 py-4 text-center text-sm text-stone-500">Nothing matches.</li>}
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
  const [menuOpen, setMenuOpen] = useState(false);
  const sidebarHidden = useSyncExternalStore(subscribeSidebar, readSidebarHidden, () => false);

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
  const hasPlaces = (places?.length ?? 0) > 0;
  const sections = navFor(role, places ?? [])
    .map((s) => ({
      ...s,
      items: s.items.filter(
        (i) => (!i.needs || !permissions || i.needs.some((p) => permissions.includes(p))) && (!i.needsPlaces || hasPlaces),
      ),
    }))
    .filter((s) => s.items.length > 0);
  // Search also finds areas, units and departments by name.
  const items = sections.flatMap((s) => s.items);
  const jumpTo = [
    ...items,
    ...flattenPlaces(places ?? [])
      .filter(({ node }) => node.level !== "group" && !items.some((i) => i.href === placeHref(node.key)))
      .map(({ node, path }) => {
        const parent = path[path.length - 1];
        return {
          href: placeHref(node.key),
          label: parent && parent.level !== "group" ? `${node.name}, ${parent.name}` : node.name,
          icon: PLACE_ICON[node.level],
        };
      }),
  ];

  if (!signedIn || rejected || !allowed) {
    return <div className="min-h-screen bg-background" aria-busy="true" />;
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 sm:px-4 print:hidden">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="flex h-10 items-center gap-2 rounded-md px-2 text-sm font-medium text-stone-700 hover:bg-stone-100 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            Menu
          </button>
          <button
            type="button"
            className="hidden h-9 w-9 items-center justify-center rounded-md text-stone-700 hover:bg-stone-100 md:flex"
            onClick={() => setSidebarHidden(!sidebarHidden)}
            aria-expanded={!sidebarHidden}
            aria-label={sidebarHidden ? "Open the menu" : "Close the menu"}
            title={sidebarHidden ? "Open the menu" : "Close the menu"}
          >
            {sidebarHidden ? <PanelLeftOpen className="h-5 w-5" aria-hidden /> : <PanelLeftClose className="h-5 w-5" aria-hidden />}
          </button>
          <Link href="/home" className="flex shrink-0 items-center gap-2.5">
            <Image src="/logo2.png" alt="The Tamarind Group" width={54} height={34} className="h-8 w-auto object-contain" />
            <span className="hidden text-base font-semibold text-brand-700 sm:block">Elimu</span>
          </Link>
          <div className="ml-1 sm:ml-3">
            <QuickJump items={jumpTo} />
          </div>
        </div>
        <UserMenu user={user} role={role} />
      </header>

      <div className="flex">
        {!sidebarHidden && (
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto border-r border-stone-200 bg-white md:block print:hidden">
            <Suspense>
              <SideNav sections={sections} />
            </Suspense>
          </aside>
        )}
        {menuOpen && (
          <div className="fixed inset-0 top-14 z-50 md:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-stone-900/30" onClick={() => setMenuOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-stone-200 bg-white shadow-xl">
              <Suspense>
                <SideNav sections={sections} onNavigate={() => setMenuOpen(false)} />
              </Suspense>
            </aside>
          </div>
        )}
        <div className="min-w-0 flex-1 px-3 pb-24 pt-5 sm:px-4 md:pt-4 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
