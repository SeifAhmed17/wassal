import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FiArrowRight as ArrowRight } from "react-icons/fi";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Guard, Home } from "@/components/app/guard";
import { Shell } from "@/components/app/shell";
import { ThemeProvider, ThemeToggle, useTheme } from "@/components/app/theme";
import { AnimatedButtonLabel, buttonVariants } from "@/components/ui/button";
import { ApiError, errorMessage } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { ChangePasswordPage } from "@/pages/change-password";
import { LoginPage } from "@/pages/login";
import { RegisterPage } from "@/pages/register";
// Page imports
import { AccountsPage } from "@/pages/leader/accounts";
import { AssignPage } from "@/pages/leader/assign";
import { CustomersPage } from "@/pages/leader/customers";
import { OrdersPage } from "@/pages/leader/orders";
import { ReportsPage } from "@/pages/leader/reports";
import { TodayPage } from "@/pages/leader/today";
import { AccountPage } from "@/pages/rider/account";
import { HistoryPage } from "@/pages/rider/history";
import { MapPage } from "@/pages/leader/map";
import { TripPage } from "@/pages/rider/trip";

// The same message twice (a failing refetch every 30 s) updates one toast instead of stacking.
const showError = (error: unknown) => {
  const message = errorMessage(error);
  toast.error(message, { toastId: message });
};

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError: showError }),
  mutationCache: new MutationCache({
    onError: showError,
    // Any change can move numbers on other pages, and a refused one means the screen is stale,
    // so every page reloads its data after either.
    onSettled: () => queryClient.invalidateQueries(),
  }),
  defaultOptions: {
    queries: {
      refetchInterval: 30_000,
      refetchOnWindowFocus: true,
      // A 4xx will not get better by asking again; network and server errors might.
      retry: (failures, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failures < 3,
    },
  },
});

function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-20 text-sm">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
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
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

function AppContent() {
  const { theme } = useTheme();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
            <Route path="/" element={<Home />} />
            <Route
              element={
                <Guard role="Rider">
                  <Shell />
                </Guard>
              }
            >
              <Route path="/trip" element={<TripPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/account" element={<AccountPage />} />
              {/* Rider pages */}
            </Route>
            <Route
              element={
                <Guard role="Leader">
                  <Shell />
                </Guard>
              }
            >
              <Route path="/map" element={<MapPage />} />
              <Route path="/today" element={<TodayPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/assign" element={<AssignPage />} />
              <Route path="/customers" element={<CustomersPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/accounts" element={<AccountsPage />} />
              {/* Leader pages */}
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <ToastContainer
          position="top-right"
          closeButton
          theme={theme}
          toastClassName="!rounded-xl !border !border-border !bg-card !text-foreground !shadow-lg"
          progressClassName="!bg-primary"
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
