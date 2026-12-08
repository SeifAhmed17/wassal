import { useFormik } from "formik";
import { FiLogIn as LogIn } from "react-icons/fi";
import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "react-toastify";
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
    validateOnBlur: true,
    validateOnChange: true,
    onSubmit: async ({ email, password }) => {
      setRefused(null);
      try {
        await login(email.trim(), password);
        toast.success("Welcome back.");
      } catch (error) {
        // 401: wrong email or password, or a disabled account. The server's words are shown as is.
        if (error instanceof ApiError && error.status === 401) setRefused(error.message);
        else toast.error(errorMessage(error));
      }
    },
  });
  const hasVisibleError =
    refused !== null ||
    (Boolean(form.touched.email) && Boolean(form.errors.email)) ||
    (Boolean(form.touched.password) && Boolean(form.errors.password));

  if (ready && user)
    return (
      <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
    );

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in with the email and password your leader gave you."
      footer={
        <>
          Need a Rider account?{" "}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Request access
          </Link>
        </>
      }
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
            onChange={(event) => {
              form.handleChange(event);
              setRefused(null);
            }}
          />
        </Field>
        <Field form={form} name="password" label="Password">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...form.getFieldProps("password")}
            onChange={(event) => {
              form.handleChange(event);
              setRefused(null);
            }}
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
