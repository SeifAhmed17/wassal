import { FiArrowRight as ArrowRight, FiGithub as Github } from "react-icons/fi";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";

const REPO = "https://github.com/SeifAhmed17/wassal";

const DESKTOP_SHOTS = [
  {
    src: "/screenshots/leader-today.png",
    title: "The leader's day",
    caption: "What is waiting, what is with riders, and what each rider delivered.",
  },
  {
    src: "/screenshots/map.png",
    title: "The Hurghada map",
    caption: "Every area is a node. The shortest road from the shop sets the delivery fee.",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" className="size-10 shrink-0" />
            <span className="text-lg font-bold tracking-tight">Wassal</span>
          </div>
          <nav className="flex items-center gap-2">
            <a
              href={REPO}
              className={buttonVariants({ variant: "ghost", className: "hidden sm:inline-flex" })}
            >
              <Github aria-hidden />
              GitHub
            </a>
            <Link to="/login" className={buttonVariants()}>
              Log in
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
              Delivery for a Hurghada shop
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Every delivery starts with a better route.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
              The leader takes the orders and hands them to the riders. Each rider opens the trip on
              a phone, sees the stops in order, and marks every order delivered.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login" className={buttonVariants({ size: "lg" })}>
                Open the app
                <ArrowRight aria-hidden />
              </Link>
              <a href={REPO} className={buttonVariants({ variant: "outline", size: "lg" })}>
                <Github aria-hidden />
                View the code
              </a>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Accounts are made by the shop's leader. Riders sign in with the email and password
              they were given.
            </p>
          </div>

          <div className="mt-14 rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-semibold tracking-tight">How the route is worked out</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              The delivery areas are one graph, with the roads between them as edges.{" "}
              <strong className="font-semibold text-foreground">Dijkstra</strong> finds the shortest
              road from the shop to the customer's area, and the fee is 15 EGP plus 2 EGP for every
              kilometre of it. When a rider starts a trip,{" "}
              <strong className="font-semibold text-foreground">Prim</strong> builds the cheapest set
              of roads that reaches every stop, and the rider visits them in the order of that walk.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
          <h2 className="text-xl font-semibold tracking-tight">Inside the app</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {DESKTOP_SHOTS.map((shot) => (
              <figure
                key={shot.src}
                className="overflow-hidden rounded-2xl border bg-card shadow-sm"
              >
                <img
                  src={shot.src}
                  alt={shot.title}
                  loading="lazy"
                  className="aspect-[16/10] w-full border-b bg-muted object-cover object-top"
                />
                <figcaption className="p-4">
                  <p className="font-semibold">{shot.title}</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{shot.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid items-start gap-8 sm:grid-cols-[300px_minmax(0,1fr)]">
            <img
              src="/screenshots/rider-trip.png"
              alt="The rider's trip on a phone"
              loading="lazy"
              className="mx-auto w-[280px] rounded-2xl border bg-card shadow-sm sm:mx-0"
            />
            <div>
              <h2 className="text-xl font-semibold tracking-tight">On the rider's phone</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                The trip shows how many stops are left and which one is next, with the customer's
                name, address, phone and the amount to collect. The rider calls from the same screen
                and marks each order delivered.
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Stops are not in the order the orders arrived. Prim's tree sets the order, so the
                rider's walk covers every stop without doubling back.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card px-4 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>Wassal · Data Structures II project · Hurghada</p>
          <a href={REPO} className="font-medium text-primary hover:underline">
            github.com/SeifAhmed17/wassal
          </a>
        </div>
      </footer>
    </div>
  );
}
