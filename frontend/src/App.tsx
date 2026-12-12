import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FiArrowRight as ArrowRight, FiShield as ShieldX } from "react-icons/fi";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import { SkeletonRows } from "@/components/app/common";
import { Shell } from "@/components/app/shell";
import { AnimatedButtonLabel, buttonVariants } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api";
import { AuthProvider, LANDING, useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { ChangePasswordPage } from "@/pages/change-password";
import { LandingPage } from "@/pages/landing";
import { LoginPage } from "@/pages/login";
import { AccountsPage } from "@/pages/leader/accounts";
import { AssignPage } from "@/pages/leader/assign";
import { CustomersPage } from "@/pages/leader/customers";
import { MapPage } from "@/pages/leader/map";
import { OrdersPage } from "@/pages/leader/orders";
import { ReportsPage } from "@/pages/leader/reports";
import { TodayPage } from "@/pages/leader/today";
import { AccountPage } from "@/pages/rider/account";
import { HistoryPage } from "@/pages/rider/history";
import { TripPage } from "@/pages/rider/trip";

const showError = (error: unknown) => {
  const message = errorMessage(error);
  toast.error(message, { toastId: message });
};

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError: showError }),
  mutationCache: new MutationCache({
    onError: showError,
    onSettled: () => queryClient.invalidateQueries(),
  }),
  defaultOptions: {
    queries: {
      refetchInterval: 30_000,
      retry: (failures, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failures < 3,
    },
  },
});

const waiting = <SkeletonRows rows={6} className="mx-auto max-w-3xl pt-16" />;

function Guard({ role }: { role: Role }) {
  const { user, ready } = useAuth();
  if (!ready) return waiting;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (user.role === role) return <Shell />;
  return (
    <div className="mx-auto mt-24 max-w-md px-4 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive-tint text-destructive">
        <ShieldX className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl">This page is not for your account</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ask your leader if you think you need it.
      </p>
      <Link to={LANDING[user.role]} className={buttonVariants({ className: "mt-6" })}>
        Back to my pages
      </Link>
    </div>
  );
}

function Home() {
  const { user, ready } = useAuth();
  if (!ready) return waiting;
  if (!user) return <LandingPage />;
  return (
    <Navigate to={user.mustChangePassword ? "/change-password" : LANDING[user.role]} replace />
  );
}

function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-20 text-sm">
      <h1 className="bg-gradient-to-r from-primary to-muted-foreground bg-clip-text text-4xl font-bold text-transparent md:text-5xl">
        404 Not Found
      </h1>
      <div className="my-5 h-px w-80 max-w-full rounded bg-gradient-to-r from-transparent via-border-strong to-transparent md:my-7" />
      <p className="max-w-lg text-center text-muted-foreground md:text-xl">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className={buttonVariants({
          className: "group mt-10 gap-1 rounded-full px-7 active:scale-95",
        })}
      >
        <AnimatedButtonLabel>Back to Home</AnimatedButtonLabel>
        <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
            <Route path="/" element={<Home />} />
            <Route element={<Guard role="Rider" />}>
              <Route path="/trip" element={<TripPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/account" element={<AccountPage />} />
            </Route>
            <Route element={<Guard role="Leader" />}>
              <Route path="/map" element={<MapPage />} />
              <Route path="/today" element={<TodayPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/assign" element={<AssignPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/accounts" element={<AccountsPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <ToastContainer
          toastClassName="!rounded-xl !border !bg-card !text-foreground !shadow-lg"
          progressClassName="!bg-primary"
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
