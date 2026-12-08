import { FiTruck } from "react-icons/fi";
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
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/Hurghada_Marina%2C_Red_Sea._32.jpg/1280px-Hurghada_Marina%2C_Red_Sea._32.jpg"
            alt="Hurghada Marina on the Red Sea, with boats and palm trees"
            className="absolute inset-0 size-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/10 to-foreground/15" />
          <div className="relative flex h-full min-h-56 flex-col justify-between p-6 text-white sm:min-h-72 sm:p-9 lg:min-h-[700px] lg:p-12">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-2 text-sm font-medium backdrop-blur">
              <FiTruck aria-hidden />
              Local deliveries, made simple
            </div>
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
            <p className="text-[11px] text-white/70">
              Photo: Sohilaali869 ·{" "}
              <a
                href="https://commons.wikimedia.org/wiki/File:Hurghada_Marina,_Red_Sea._32.jpg"
                target="_blank"
                rel="noreferrer"
                className="underline-offset-2 hover:text-white hover:underline"
              >
                Wikimedia Commons
              </a>{" "}
              ·{" "}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noreferrer"
                className="underline-offset-2 hover:text-white hover:underline"
              >
                CC BY-SA 4.0
              </a>
            </p>
          </div>
        </aside>

        <section className="flex items-center px-6 py-9 sm:px-10 sm:py-12 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-9 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                  <FiTruck className="size-5" aria-hidden />
                </span>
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
