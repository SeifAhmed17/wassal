import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A plain table that scrolls sideways on a phone. */
export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-slate-50/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Th({ right, className, ...props }: ComponentProps<"th"> & { right?: boolean }) {
  return (
    <th className={cn("px-4 py-3 font-medium", right && "text-right", className)} {...props} />
  );
}

export function Td({ right, className, ...props }: ComponentProps<"td"> & { right?: boolean }) {
  return (
    <td className={cn("px-4 py-3 align-top", right && "text-right tnum", className)} {...props} />
  );
}
