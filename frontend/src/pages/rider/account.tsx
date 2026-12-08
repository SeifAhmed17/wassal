import { KeyRound, LogOut } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, Panel } from "@/components/app/common";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export function AccountPage() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const facts: [string, string][] = [
    ["Name", user.name],
    ["Email", user.email],
    ["Role", user.role],
  ];
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Account" />
      <Panel className="p-6">
        <dl className="space-y-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-lg font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/change-password" className={buttonVariants({ variant: "outline" })}>
            <KeyRound aria-hidden /> Change password
          </Link>
          <Button variant="destructive" onClick={() => void logout()}>
            <LogOut aria-hidden /> Log out
          </Button>
        </div>
      </Panel>
    </div>
  );
}
