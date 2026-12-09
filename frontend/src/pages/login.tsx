import { useFormik } from "formik";
import { useState, type ChangeEvent } from "react";
import { FiLogIn as LogIn } from "react-icons/fi";
import { Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AuthCard } from "@/components/app/auth-card";
import { InlineAlert, SubmitButton } from "@/components/app/common";
import { Field } from "@/components/app/field";
import { Input, PasswordInput } from "@/components/ui/input";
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
        toast.success("Welcome back.");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) setRefused(error.message);
        else toast.error(errorMessage(error));
      }
    },
  });

  if (ready && user)
    return (
      <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
    );

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    form.handleChange(event);
    setRefused(null);
  };
  const hasVisibleError =
    refused !== null ||
    !!(form.touched.email && form.errors.email) ||
    !!(form.touched.password && form.errors.password);

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in with the email and password your leader gave you."
    >
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        {refused && <InlineAlert tone="danger" title={refused} />}
        <Field form={form} name="email" label="Email">
          <Input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="name@example.com"
            {...form.getFieldProps("email")}
            onChange={onChange}
          />
        </Field>
        <Field form={form} name="password" label="Password">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...form.getFieldProps("password")}
            onChange={onChange}
          />
        </Field>
        <SubmitButton
          type="submit"
          className="w-full"
          loading={form.isSubmitting}
          disabled={hasVisibleError}
          animatedLabel="Log in"
        >
          <LogIn aria-hidden />
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
