import {
  FiClipboard as ClipboardList,
  FiChevronDown as ChevronDown,
  FiChevronLeft as ChevronLeft,
  FiChevronRight as ChevronRight,
  FiClock as HistoryIcon,
  FiKey as KeyRound,
  FiGrid as LayoutDashboard,
  FiLogOut as LogOut,
  FiMap as MapIcon,
  FiMenu as Menu,
  FiNavigation as Navigation,
  FiSend as Send,
  FiTrendingUp as TrendingUp,
  FiUser as User,
  FiUserCheck as UserCog,
  FiUsers as Users,
  FiX as X,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { gainedOrder, openOrderIds } from "@/lib/news";
import { myTripQuery, todayQuery } from "@/lib/queries";
import type { Me, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV: Record<Role, { to: string; label: string; icon: IconType }[]> = {
  Rider: [
    { to: "/trip", label: "My trip", icon: Navigation },
    { to: "/history", label: "History", icon: HistoryIcon },
    { to: "/account", label: "Account", icon: User },
  ],
  Leader: [
    { to: "/today", label: "Today", icon: LayoutDashboard },
    { to: "/orders", label: "Orders", icon: ClipboardList },
    { to: "/assign", label: "Assign", icon: Send },
    { to: "/customers", label: "Customers", icon: Users },
    { to: "/reports", label: "Reports", icon: TrendingUp },
    { to: "/map", label: "Map", icon: MapIcon },
    { to: "/accounts", label: "Accounts", icon: UserCog },
  ],
};

function RiderWatcher() {
  const { data } = useQuery(myTripQuery);
  const seen = useRef<number[] | undefined>(undefined);
  useEffect(() => {
    if (!data) return;
    const ids = openOrderIds(data);
    if (gainedOrder(seen.current, ids)) toast.info("New order for you");
    seen.current = ids;
  }, [data]);
  return null;
}

function LeaderWatcher() {
  const { data } = useQuery(todayQuery);
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!data) return;
    if (seen.current !== undefined && data.sentBack > seen.current)
      toast.warning("An order was sent back");
    seen.current = data.sentBack;
  }, [data]);
  return null;
}

function Brand({ onClick, compact = false }: { onClick?: () => void; compact?: boolean }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label={compact ? "Wassal home" : undefined}
      title={compact ? "Wassal home" : undefined}
      className={`flex items-center ${compact ? "justify-center" : "gap-3"}`}
    >
      <img src="/favicon.svg" alt="" className="size-10 shrink-0" />
      {!compact && <span className="text-lg font-semibold leading-tight">Wassal</span>}
    </Link>
  );
}

function NavMenu({
  onNavigate,
  collapsed = false,
}: {
  onNavigate: () => void;
  collapsed?: boolean;
}) {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <div className="flex flex-1 flex-col">
      <nav aria-label="Main" className="flex-1 space-y-1">
        {NAV[user.role].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            aria-label={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center rounded-xl py-2.5 text-sm font-medium transition",
                collapsed ? "justify-center px-0" : "gap-3 px-3",
                isActive
                  ? "bg-primary-tint text-primary"
                  : "text-fg-secondary hover:bg-primary-tint hover:text-foreground",
              )
            }
          >
            <Icon className="size-[18px]" aria-hidden />
            {!collapsed && label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-6 border-t border-border pt-4">
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          animatedLabel={collapsed ? undefined : "Log out"}
          title={collapsed ? "Log out" : undefined}
          aria-label={collapsed ? "Log out" : undefined}
          onClick={() => void logout()}
        >
          <LogOut aria-hidden />
        </Button>
        {!collapsed && (
          <p className="mt-4 px-3 text-xs text-muted-foreground">
            © {new Date().getFullYear()} Wassal
          </p>
        )}
      </div>
    </div>
  );
}

function ProfileMenu({ user, logout }: { user: Me; logout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        className="h-auto gap-2 px-2 py-1.5"
        aria-label={`Account options for ${user.name}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-tint text-primary">
          <User aria-hidden />
        </span>
        <span className="text-right">
          <span className="block max-w-48 truncate text-sm font-semibold">{user.name}</span>
          <span className="block text-xs text-muted-foreground">{user.role}</span>
        </span>
        <ChevronDown
          className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </Button>
      {open && (
        <div
          className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-border bg-card p-2 shadow-lg"
          role="group"
          aria-label="Account actions"
        >
          <Link
            to="/change-password"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-primary-tint"
            onClick={() => setOpen(false)}
          >
            <KeyRound aria-hidden className="size-4 text-primary" />
            Change password
          </Link>
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start px-3 py-2.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
            animatedLabel="Log out"
            onClick={() => {
              setOpen(false);
              void logout();
            }}
          >
            <LogOut aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}

export function Shell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const closeMenu = () => setMenuOpen(false);
  const currentPage = user && NAV[user.role].find(({ to }) => to === location.pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col gap-8 border-r border-border bg-card py-6 transition-[width] duration-300 ease-in-out lg:flex ${
          sidebarOpen ? "w-[272px] px-4" : "w-[72px] px-2"
        }`}
      >
        <Brand compact={!sidebarOpen} />
        <NavMenu onNavigate={closeMenu} collapsed={!sidebarOpen} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div aria-hidden className="absolute inset-0 bg-foreground/40" onClick={closeMenu} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-8 bg-card px-4 py-6 shadow-2xl">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              className="absolute right-2 top-2"
              onClick={closeMenu}
            >
              <X aria-hidden />
            </Button>
            <Brand onClick={closeMenu} />
            <NavMenu onNavigate={closeMenu} />
          </div>
        </div>
      )}

      <div
        className={`flex min-h-dvh flex-col transition-[padding-left] duration-300 ease-in-out ${
          sidebarOpen ? "lg:pl-[272px]" : "lg:pl-[72px]"
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6 lg:px-10">
          <div className="lg:hidden">
            <Brand />
          </div>
          <div className="hidden min-w-0 items-center gap-3 lg:flex">
            <Button
              variant="ghost"
              size="icon"
              aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen((open) => !open)}
            >
              {sidebarOpen ? <ChevronLeft aria-hidden /> : <ChevronRight aria-hidden />}
            </Button>
            <p className="min-w-0 truncate text-sm font-semibold">
              {currentPage?.label ?? "Dashboard"}
            </p>
          </div>
          <div className="hidden items-center gap-3 lg:flex">
            {user && <ProfileMenu user={user} logout={logout} />}
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <Button
              variant="outline"
              size="icon"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu aria-hidden />
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
      {user?.role === "Rider" && <RiderWatcher />}
      {user?.role === "Leader" && <LeaderWatcher />}
    </div>
  );
}
