import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import {
  FiAlertCircle as AlertCircle,
  FiChevronLeft as ChevronLeft,
  FiChevronRight as ChevronRight,
  FiInbox as Inbox,
  FiLoader as Loader2,
  FiX as X,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import type { OrderStatus, OrderView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Modal } from "./modal";

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-3xl leading-tight tracking-tight sm:text-4xl capitalize">{title}</h1>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card shadow-sm shadow-foreground/[0.03]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div data-empty className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-tint text-primary">
        <Inbox className="size-6" aria-hidden />
      </span>
      <p className="mt-4 font-semibold">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-2 p-4", className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="animate-pulse rounded-xl bg-disabled/30 h-10 w-full" />
      ))}
    </div>
  );
}

export function Loading<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError)
    return <EmptyState title="Could not load this" description={errorMessage(query.error)} />;
  return <SkeletonRows />;
}

const STATUS: Record<OrderStatus, [string, string]> = {
  New: ["Waiting", "bg-primary-tint text-primary"],
  WithRider: ["With rider", "bg-muted text-fg-secondary"],
  Delivered: ["Delivered", "bg-success-tint text-success"],
  Cancelled: ["Cancelled", "bg-destructive-tint text-destructive"],
};

export function StatusBadge({ order }: { order: OrderView }) {
  const [label, look] =
    order.status === "New" && order.notDeliveredReason !== null
      ? ["Sent back", "bg-warning-tint text-warning"]
      : STATUS[order.status];
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        look,
      )}
    >
      {label}
    </span>
  );
}

export function SubmitButton({
  loading,
  children,
  ...props
}: ComponentProps<typeof Button> & { loading?: boolean }) {
  return (
    <Button {...props} disabled={loading || props.disabled}>
      {loading && <Loader2 className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}

const MOBILE = "(max-width: 639px)";

export function Pager({
  page,
  pageSize,
  totalCount,
  onPage,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  totalCount: number;
  onPage: (p: number) => void;
  onPageSizeChange: (size: number) => void;
}) {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE).matches);
  const pageSizes = isMobile ? [5, 10, 15] : [10, 25, 50, 100];
  const pages = Math.max(1, Math.ceil(totalCount / pageSize));

  useEffect(() => {
    const media = window.matchMedia(MOBILE);
    const update = () => setIsMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!pageSizes.includes(pageSize)) onPageSizeChange(10);
  });

  if (totalCount === 0) return null;
  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
        <span className="tnum">
          Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)} of{" "}
          {totalCount}
        </span>
        <label className="flex items-center gap-2 whitespace-nowrap">
          Rows per page
          <select
            aria-label="Rows per page"
            className="h-9 rounded-lg border border-border-strong bg-card py-1 pl-2.5 pr-8 text-sm text-foreground outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <span className="tnum whitespace-nowrap">
          Page {page} of {pages}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  onClose,
  title,
  description,
  confirmLabel,
  confirmIcon,
  onConfirm,
  destructive = true,
}: {
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  confirmIcon: ReactNode;
  onConfirm: () => Promise<unknown>;
  destructive?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal onClose={onClose} title={title}>
      <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" autoFocus onClick={onClose}>
          <X aria-hidden />
          Keep it
        </Button>
        <SubmitButton
          variant={destructive ? "destructive" : "default"}
          loading={busy}
          animatedLabel={confirmLabel}
          onClick={async () => {
            setBusy(true);
            await onConfirm().catch(() => undefined);
            setBusy(false);
            onClose();
          }}
        >
          {confirmIcon}
        </SubmitButton>
      </div>
    </Modal>
  );
}

const TONES: Record<"info" | "warning" | "danger", [string, string]> = {
  info: ["border-info-border bg-primary-tint", "text-primary"],
  warning: ["border-warning-border bg-warning-tint", "text-warning"],
  danger: ["border-destructive-border bg-destructive-tint", "text-destructive"],
};

export function InlineAlert({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof TONES;
  title: string;
  children?: ReactNode;
}) {
  const [look, iconLook] = TONES[tone];
  return (
    <div
      className={cn(
        "flex gap-3 rounded-2xl border p-4 text-sm leading-6 shadow-sm",
        look,
        "text-foreground",
      )}
      role={tone === "danger" ? "alert" : "status"}
    >
      <AlertCircle className={cn("mt-0.5 size-4 shrink-0", iconLook)} aria-hidden />
      <div>
        <p className="font-medium">{title}</p>
        {children && <div className="mt-0.5 text-fg-secondary">{children}</div>}
      </div>
    </div>
  );
}
