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
  FiTruck as Truck,
  FiUser as User,
  FiUserCheck as UserCog,
  FiUsers as Users,
  FiX as X,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { LeaderWatcher, RiderWatcher } from "@/components/app/watchers";
import { ThemeToggle } from "@/components/app/theme";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import type { Me, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: IconType };

const NAV: Record<Role, NavItem[]> = {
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

function Brand({
  onClick,
  compact = false,
}: {
  onClick?: (() => void) | undefined;
  compact?: boolean;
}) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label={compact ? "Wassal home" : undefined}
      title={compact ? "Wassal home" : undefined}
      className={`flex items-center ${compact ? "justify-center" : "gap-3"}`}
    >
      <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Truck className="size-5" aria-hidden />
      </span>
      {!compact && (
        <span>
          <span className="block text-lg font-semibold leading-tight">Wassal</span>
          <span className="block text-xs text-muted-foreground">Deliveries in Hurghada</span>
        </span>
      )}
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
      <div
        className={cn(
          "mt-6 space-y-2 border-t border-border pt-4",
          collapsed && "flex flex-col items-center",
        )}
      >
        <Link
          to="/change-password"
          onClick={onNavigate}
          title={collapsed ? "Change password" : undefined}
          aria-label={collapsed ? "Change password" : undefined}
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: collapsed ? "w-full justify-center px-0" : "w-full justify-center",
          })}
        >
          <KeyRound aria-hidden />
          {!collapsed && "Change password"}
        </Link>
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

/** The frame of every page after login: a sidebar on a computer, a menu button and side menu on a phone. */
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
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{currentPage?.label ?? "Dashboard"}</p>
              <p className="text-xs text-muted-foreground">Delivery management · Hurghada</p>
            </div>
          </div>
          <div className="hidden items-center gap-3 lg:flex">
            <ThemeToggle />
            {user && <ProfileMenu user={user} logout={logout} />}
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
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
        <footer className="mt-auto border-t border-border bg-card px-4 py-4 sm:px-6 lg:px-10">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Wassal</p>
            <p>Delivery management for Hurghada, Egypt</p>
          </div>
        </footer>
      </div>
      {user?.role === "Rider" && <RiderWatcher />}
      {user?.role === "Leader" && <LeaderWatcher />}
    </div>
  );
}
