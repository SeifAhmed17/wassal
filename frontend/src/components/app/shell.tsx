import {
  ClipboardList,
  History as HistoryIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Navigation,
  Send,
  TrendingUp,
  Truck,
  User,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { LeaderWatcher, RiderWatcher } from "@/components/app/watchers";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: LucideIcon };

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

function Brand({ onClick }: { onClick?: (() => void) | undefined }) {
  return (
    <Link to="/" onClick={onClick} className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Truck className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-lg font-semibold leading-tight">Wassal</span>
        <span className="block text-xs text-muted-foreground">Deliveries in Hurghada</span>
      </span>
    </Link>
  );
}

function NavMenu({ onNavigate }: { onNavigate: () => void }) {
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
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive
                  ? "bg-primary-tint text-primary"
                  : "text-fg-secondary hover:bg-slate-50 hover:text-foreground",
              )
            }
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-6 border-t border-border pt-4">
        <p className="truncate text-sm font-semibold">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {user.role} · {user.email}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to="/change-password"
            onClick={onNavigate}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <KeyRound aria-hidden /> Password
          </Link>
          <Button variant="ghost" size="sm" onClick={() => void logout()}>
            <LogOut aria-hidden /> Log out
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The frame of every page after login: a sidebar on a computer, a menu button and side menu on a phone. */
export function Shell() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[272px] flex-col gap-8 border-r border-border bg-white px-4 py-6 lg:flex">
        <Brand />
        <NavMenu onNavigate={closeMenu} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div aria-hidden className="absolute inset-0 bg-slate-950/40" onClick={closeMenu} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-8 bg-white px-4 py-6 shadow-2xl">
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

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <Brand />
          <Button
            variant="outline"
            size="icon"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu aria-hidden />
          </Button>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
      {user?.role === "Rider" && <RiderWatcher />}
      {user?.role === "Leader" && <LeaderWatcher />}
    </div>
  );
}
