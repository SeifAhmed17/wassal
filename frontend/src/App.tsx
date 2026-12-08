import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { toast } from "sonner";
import { Guard, Home } from "@/components/app/guard";
import { Shell } from "@/components/app/shell";
import { buttonVariants } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { ChangePasswordPage } from "@/pages/change-password";
import { LoginPage } from "@/pages/login";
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
  toast.error(message, { id: message });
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
    <div className="mx-auto mt-24 max-w-md px-4 text-center">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">The link may be old or mistyped.</p>
      <Link to="/" className={buttonVariants({ className: "mt-6" })}>
        Go to my pages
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
        <Toaster position="top-center" closeButton richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
