import { Truck } from "lucide-react";
import type { ReactNode } from "react";
import { Panel } from "@/components/app/common";

/** The centred card of the login and change-password pages. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Truck className="size-5" aria-hidden />
          </span>
          <span className="text-2xl font-semibold">Wassal</span>
        </div>
        <Panel className="p-6 sm:p-8">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </Panel>
      </div>
    </div>
  );
}
