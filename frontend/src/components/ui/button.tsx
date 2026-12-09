import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  default: "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover",
  destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
  outline:
    "border border-border-strong bg-card text-foreground shadow-sm hover:border-primary/40 hover:bg-primary-tint",
  ghost: "text-primary hover:bg-primary-tint",
};

const SIZES = {
  default: "h-11 px-5",
  sm: "h-9 rounded-lg px-3 text-xs",
  lg: "h-12 px-7",
  icon: "size-11",
};

type Look = {
  variant?: keyof typeof VARIANTS | undefined;
  size?: keyof typeof SIZES | undefined;
  className?: string | undefined;
};

export const buttonVariants = ({ variant = "default", size = "default", className }: Look = {}) =>
  cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
    VARIANTS[variant],
    SIZES[size],
    className,
  );

export function AnimatedButtonLabel({ children }: { children: ReactNode }) {
  return (
    <span className="relative block h-6 overflow-hidden leading-6">
      <span className="block transition-transform duration-300 group-hover:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-full block w-full -translate-x-1/2 transition-transform duration-300 group-hover:-translate-y-full"
      >
        {children}
      </span>
    </span>
  );
}

export function Button({
  className,
  variant,
  size,
  animatedLabel,
  children,
  ...props
}: ComponentProps<"button"> & Look & { animatedLabel?: string | undefined }) {
  return (
    <button
      className={buttonVariants({
        variant,
        size,
        className: cn(className, animatedLabel && "group"),
      })}
      {...props}
    >
      {children}
      {animatedLabel && <AnimatedButtonLabel>{animatedLabel}</AnimatedButtonLabel>}
    </button>
  );
}
