import { FiInfo } from "react-icons/fi";
import { Link, Navigate } from "react-router-dom";
import { AuthCard } from "@/components/app/auth-card";
import { InlineAlert } from "@/components/app/common";
import { buttonVariants } from "@/components/ui/button";
import { LANDING, useAuth } from "@/lib/auth";

export function RegisterPage() {
  const { user, ready } = useAuth();

  if (ready && user)
    return (
      <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
    );

  return (
    <AuthCard
      title="Get started with Wassal"
      description="Rider accounts are set up by your delivery team to keep access secure."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        <InlineAlert tone="info" title="Ask your Leader to create your Rider account.">
          They will share your sign-in details with you. On your first sign-in, you can choose a
          password of your own.
        </InlineAlert>
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted p-4">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
            <FiInfo aria-hidden />
          </span>
          <p className="text-sm leading-6 text-fg-secondary">
            Public self-registration is not available for this service. This page will not ask for
            or send your personal information.
          </p>
        </div>
        <Link to="/login" className={buttonVariants({ className: "w-full" })}>
          Continue to sign in
        </Link>
      </div>
    </AuthCard>
  );
}
