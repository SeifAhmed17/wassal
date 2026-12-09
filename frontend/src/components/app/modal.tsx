import { useEffect, useId, useRef, type ReactNode } from "react";
import { FiX as X } from "react-icons/fi";
import { cn } from "@/lib/utils";

export function Modal({
  onClose,
  title,
  children,
  className,
}: {
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOn = useRef<EventTarget | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        pressedOn.current = event.target;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOn.current === event.currentTarget)
          onClose();
      }}
      className={cn(
        "backdrop:bg-foreground/45 backdrop:backdrop-blur-sm fixed left-1/2 top-1/2 m-0 max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-0",
        className,
      )}
    >
      <div className="flex max-h-[90dvh] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-foreground/20">
        <div className="flex items-start justify-between gap-4 border-b px-6 py-5">
          <h2 id={titleId} className="text-xl font-semibold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-primary-tint hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </dialog>
  );
}
