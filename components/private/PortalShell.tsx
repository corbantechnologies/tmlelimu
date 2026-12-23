"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { signOutToLogin } from "@/lib/signOutToLogin";
import {
  Award,
  Briefcase,
  Building2,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  X,
  type LucideIcon,
  Network,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMyAccess } from "@/hooks/roles/actions";
import type { Workspace } from "@/services/roles";

/** `needs`: any one of these permissions shows the item. Leave it out to always show it. */
type NavItem = { href: string; label: string; icon: LucideIcon; needs?: string[] };
type NavSection = { section: string | null; items: NavItem[] };

type SessionUser = {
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

const NAV: Record<PortalRole, NavSection[]> = {
  hr: [
    { section: null, items: [{ href: "/hr/dashboard", label: "Overview", icon: LayoutDashboard }] },
    { section: "Library", items: [{ href: "/hr/sops", label: "SOPs", icon: FileText, needs: ["content.manage", "content.view_all"] }] },
    {
      section: "People",
      items: [
        { href: "/hr/employees", label: "Employees", icon: Users, needs: ["people.manage", "roles.manage"] },
        { href: "/hr/organisation", label: "Organisation", icon: Network, needs: ["organisation.manage"] },
        { href: "/hr/departments", label: "Departments", icon: Building2, needs: ["organisation.manage", "departments.manage_own"] },
        { href: "/hr/roles", label: "Roles", icon: ShieldCheck, needs: ["roles.manage"] },
      ],
    },
    { section: "Recognition", items: [{ href: "/hr/badges", label: "Badges", icon: Award }] },
  ],
  manager: [
    { section: null, items: [{ href: "/manager/dashboard", label: "Overview", icon: LayoutDashboard }] },
    { section: "Library", items: [{ href: "/manager/team-sops", label: "Team SOPs", icon: Briefcase }] },
    { section: "Recognition", items: [{ href: "/manager/badges", label: "Badges", icon: Award }] },
  ],
  employee: [
    { section: null, items: [{ href: "/employee/dashboard", label: "Overview", icon: LayoutDashboard }] },
    { section: "Library", items: [{ href: "/employee/sops", label: "SOP library", icon: FileText }] },
    { section: "Recognition", items: [{ href: "/employee/badges", label: "My badges", icon: Award }] },
  ],
};

// Sidebar visibility is remembered across pages and visits.
const SIDEBAR_KEY = "elimu_sidebar_hidden";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const sidebarHidden = useSyncExternalStore(subscribeSidebar, readSidebarHidden, () => false);

  useEffect(() => setMenuOpen(false), [pathname]);

  const area = pathname.split("/")[1];
  const needed: PortalRole = area === "hr" || area === "manager" ? area : "employee";
  const signedIn = status === "authenticated" && !!(session?.user as { token?: string } | undefined)?.token;
  const allowed = RANK[role] >= RANK[needed];
  // The API no longer accepts this sign-in, for example after the account was deactivated.
  const rejected = (accessError as { response?: { status?: number } } | null)?.response?.status === 401;

  useEffect(() => {
    if (status === "loading") return;
    if (!signedIn || rejected) signOutToLogin();
    else if (!allowed && !accessLoading) router.replace(`/${role}/dashboard`);
  }, [status, signedIn, rejected, allowed, accessLoading, role, router]);

  const permissions = user.permissions;
  const sections = useMemo(
    () =>
      NAV[role]
        .map((s) => ({
          ...s,
          items: s.items.filter((i) => !i.needs || !permissions || i.needs.some((p) => permissions.includes(p))),
        }))
        .filter((s) => s.items.length > 0),
    [role, permissions],
  );
  const everyItem = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  // Only the most specific match lights up.
  const activeHref = everyItem
    .map((i) => i.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  if (!signedIn || rejected || !allowed) {
    return <div className="min-h-screen bg-background" aria-busy="true" />;
  }

  const nav = (
    <nav className="space-y-4 p-3">
      {sections.map((section) => (
        <div key={section.section ?? "main"} className="space-y-0.5">
          {section.section && (
            <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wide text-stone-400">{section.section}</p>
          )}
          {section.items.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm",
                  active
                    ? "bg-brand-50 font-medium text-brand-700"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 sm:px-4 print:hidden">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="rounded p-1.5 text-stone-600 hover:bg-stone-100 md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <button
            type="button"
            className="hidden rounded p-1.5 text-stone-600 hover:bg-stone-100 md:inline-flex"
            onClick={() => setSidebarHidden(!sidebarHidden)}
            aria-label={sidebarHidden ? "Show the menu" : "Hide the menu"}
            title={sidebarHidden ? "Show the menu" : "Hide the menu"}
          >
            {sidebarHidden ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
          <Link href={NAV[role][0].items[0].href} className="flex shrink-0 items-center gap-2">
            <Image src="/logo2.png" alt="Tamarind" width={36} height={23} className="h-6 w-auto object-contain" />
            <span className="hidden leading-none sm:block">
              <span className="block text-sm font-semibold tracking-tight text-brand-700">TAMARIND</span>
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-stone-500">Elimu</span>
            </span>
          </Link>
          <div className="ml-1 sm:ml-3">
            <QuickJump items={everyItem} />
          </div>
        </div>
        <UserMenu user={user} role={role} />
      </header>

      <div className="flex">
        {!sidebarHidden && (
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto border-r border-stone-200 bg-white md:block print:hidden">
            {nav}
          </aside>
        )}
        {menuOpen && (
          <div className="fixed inset-0 top-14 z-40 md:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-stone-900/30" onClick={() => setMenuOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-stone-200 bg-white shadow-xl">
              {nav}
            </aside>
          </div>
        )}
        <div className="min-w-0 flex-1 px-3 py-5 sm:px-4 sm:py-4 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
