import { useFormik } from "formik";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";
import { AuthCard } from "@/components/app/auth-card";
import { InlineAlert, SubmitButton } from "@/components/app/common";
import { Field } from "@/components/app/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ApiError, errorMessage } from "@/lib/api";
import { LANDING, useAuth } from "@/lib/auth";
import { loginSchema } from "@/lib/schemas";

export function LoginPage() {
  const { user, ready, login } = useAuth();
  const [refused, setRefused] = useState<string | null>(null);
  const form = useFormik({
    initialValues: { email: "", password: "" },
    validationSchema: loginSchema,
    onSubmit: async ({ email, password }) => {
      setRefused(null);
      try {
        await login(email.trim(), password);
      } catch (error) {
        // 401: wrong email or password, or a disabled account. The server's words are shown as is.
        if (error instanceof ApiError && error.status === 401) setRefused(error.message);
        else toast.error(errorMessage(error));
      }
    },
  });

  if (ready && user)
    return (
      <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
    );

  return (
    <AuthCard title="Log in" description="Use the email and password your leader gave you.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {refused && <InlineAlert tone="danger" title={refused} />}
        <Field form={form} name="email" label="Email">
          <Input id="email" type="email" autoComplete="username" {...form.getFieldProps("email")} />
        </Field>
        <Field form={form} name="password" label="Password">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            {...form.getFieldProps("password")}
          />
        </Field>
        <SubmitButton type="submit" className="w-full" loading={form.isSubmitting}>
          Log in
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
