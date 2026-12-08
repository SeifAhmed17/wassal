import { FiShield as ShieldX } from "react-icons/fi";
import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { SkeletonRows } from "@/components/app/common";
import { buttonVariants } from "@/components/ui/button";
import { LANDING, useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";

const Waiting = () => <SkeletonRows rows={6} className="mx-auto max-w-3xl pt-16" />;

/** Lets a page through only for a logged-in user of this role who has chosen their own password. */
export function Guard({ role, children }: { role: Role; children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return <Waiting />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (user.role !== role) return <NotAllowed home={LANDING[user.role]} />;
  return children;
}

/** "/" sends each user to their own first page. */
export function Home() {
  const { user, ready } = useAuth();
  if (!ready) return <Waiting />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
  );
}

function NotAllowed({ home }: { home: string }) {
  return (
    <div className="mx-auto mt-24 max-w-md px-4 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive-tint text-destructive">
        <ShieldX className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-semibold">This page is not for your account</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ask your leader if you think you need it.
      </p>
      <Link to={home} className={buttonVariants({ className: "mt-6" })}>
        Back to my pages
      </Link>
    </div>
  );
}
