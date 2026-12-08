import { FiKey as KeyRound, FiLogOut as LogOut } from "react-icons/fi";
import { Link } from "react-router-dom";
import { PageHeader, Panel } from "@/components/app/common";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export function AccountPage() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const facts: [string, string][] = [
    ["Sign-in email", user.email],
    ["Account type", user.role === "Rider" ? "Driver" : user.role],
  ];
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="w-full">
      <PageHeader
        title="My account"
        description="Review your driver profile and manage your password or sign out."
      />
      <Panel className="overflow-hidden">
        <div className="flex items-center gap-4 bg-primary-tint p-5 sm:p-6">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-primary-foreground">
            {initials}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold">{user.name}</h2>
            <p className="mt-1 text-sm text-fg-secondary">Driver account</p>
          </div>
        </div>
        <dl className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
              <dd className="mt-1 break-words text-base font-medium sm:text-lg">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-4 border-t border-border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-semibold">Password and access</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Change your password or sign out of this device.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link to="/change-password" className={buttonVariants({ variant: "outline" })}>
              <KeyRound aria-hidden /> Change password
            </Link>
            <Button variant="destructive" animatedLabel="Log out" onClick={() => void logout()}>
              <LogOut aria-hidden />
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
