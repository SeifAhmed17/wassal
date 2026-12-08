import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/app/theme";

/** Shared split-screen layout for authentication and account access pages. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-3 py-5 sm:px-6 sm:py-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-xl shadow-foreground/10 lg:min-h-[700px] lg:grid-cols-2">
        <aside className="relative min-h-56 overflow-hidden bg-foreground sm:min-h-72 lg:min-h-full">
          {/* Bahaa Mourad on Unsplash (Unsplash License: free to use, no credit required). */}
          <img
            src="https://images.unsplash.com/photo-1722264219947-725d4e20ef23?fm=jpg&q=70&w=1280&auto=format&fit=crop"
            alt="A drone view over Hurghada and the Red Sea"
            className="absolute inset-0 size-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/10 to-foreground/15" />
          <div className="relative flex h-full min-h-56 flex-col justify-end p-6 text-white sm:min-h-72 sm:p-9 lg:min-h-[700px] lg:p-12">
            <div className="max-w-md pb-1">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-100">
                Wassal · Hurghada
              </p>
              <p className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:hidden">
                Delivery, made simple.
              </p>
              <p className="mt-3 hidden text-3xl font-semibold leading-tight tracking-tight sm:block sm:text-4xl">
                Every delivery starts with a better route.
              </p>
              <p className="mt-3 max-w-sm text-sm leading-6 text-white/80 sm:text-base">
                Keep your team, orders and delivery areas moving together.
              </p>
            </div>
          </div>
        </aside>

        <section className="flex items-center px-6 py-9 sm:px-10 sm:py-12 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-9 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img src="/favicon.svg" alt="" className="size-11 shrink-0 shadow-sm" />
                <span>
                  <span className="block text-xl font-bold tracking-tight">Wassal</span>
                  <span className="block text-xs text-muted-foreground">Delivery management</span>
                </span>
              </div>
              <ThemeToggle />
            </div>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-[2rem]">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
            <div className="mt-7">{children}</div>
            {footer && (
              <div className="mt-7 border-t border-border pt-5 text-center text-sm text-muted-foreground">
                {footer}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
