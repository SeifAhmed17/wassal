import { useFormik } from "formik";
import { FiArrowLeft as ArrowLeft, FiKey as KeyRound, FiLogOut as LogOut } from "react-icons/fi";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AuthCard } from "@/components/app/auth-card";
import { SkeletonRows, SubmitButton } from "@/components/app/common";
import { Field } from "@/components/app/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { api, errorMessage } from "@/lib/api";
import { LANDING, useAuth } from "@/lib/auth";
import { changePasswordSchema, NEW_PASSWORD_HINT } from "@/lib/schemas";
import type { TokenResponse } from "@/lib/types";

export function ChangePasswordPage() {
  const { user, ready, startSession, logout } = useAuth();
  const navigate = useNavigate();
  const form = useFormik({
    initialValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    validationSchema: changePasswordSchema,
    onSubmit: async ({ currentPassword, newPassword }) => {
      try {
        // The server clears "must change", logs out every other device and returns a fresh pair.
        const { data } = await api.post<TokenResponse>("/auth/change-password", {
          currentPassword,
          newPassword,
        });
        startSession(data);
        toast.success("Password changed.");
        navigate(LANDING[data.user.role], { replace: true });
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
  });

  if (!ready) return <SkeletonRows rows={4} className="mx-auto max-w-md pt-24" />;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <AuthCard
      title="Change your password"
      description={
        user.mustChangePassword
          ? "Your account was set up by someone else, so choose your own password before you start."
          : "Other devices you use will need to log in again."
      }
    >
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Field
          form={form}
          name="currentPassword"
          label={user.mustChangePassword ? "Password you were given" : "Current password"}
        >
          <PasswordInput
            id="currentPassword"
            autoComplete="current-password"
            placeholder={
              user.mustChangePassword ? "Enter the password you were given" : "Current password"
            }
            {...form.getFieldProps("currentPassword")}
          />
        </Field>
        <Field form={form} name="newPassword" label="New password">
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            placeholder="Create a new password"
            {...form.getFieldProps("newPassword")}
          />
        </Field>
        <p className="-mt-2 px-2 text-xs text-muted-foreground">{NEW_PASSWORD_HINT}</p>
        <Field form={form} name="confirmPassword" label="New password again">
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Repeat your new password"
            {...form.getFieldProps("confirmPassword")}
          />
        </Field>
        <SubmitButton
          type="submit"
          className="w-full"
          loading={form.isSubmitting}
          animatedLabel="Change password"
        >
          <KeyRound aria-hidden />
        </SubmitButton>
        {user.mustChangePassword ? (
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            animatedLabel="Log out"
            onClick={() => void logout()}
          >
            <LogOut aria-hidden />
          </Button>
        ) : (
          <Link
            to={LANDING[user.role]}
            className={buttonVariants({ variant: "ghost", className: "w-full" })}
          >
            <ArrowLeft aria-hidden />
            Back
          </Link>
        )}
      </form>
    </AuthCard>
  );
}
