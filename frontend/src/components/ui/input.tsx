import { useState, type ComponentProps } from "react";
import { FiEye as Eye, FiEyeOff as EyeOff } from "react-icons/fi";
import { cn } from "@/lib/utils";

const box =
  "w-full rounded-xl border border-border-strong bg-card px-4 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground";

export const Input = ({ className, ...props }: ComponentProps<"input">) => (
  <input className={cn("h-11", box, className)} {...props} />
);

export const Textarea = (props: ComponentProps<"textarea">) => (
  <textarea className={cn("min-h-28 py-3", box)} {...props} />
);

export const Label = ({ className, ...props }: ComponentProps<"label">) => (
  <label
    className={cn("block p-2 text-sm font-semibold leading-5 text-foreground", className)}
    {...props}
  />
);

export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input
        type={shown ? "text" : "password"}
        className={cn("pr-11 [&::-ms-reveal]:hidden", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        disabled={props.disabled}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-primary-tint hover:text-primary disabled:pointer-events-none disabled:opacity-50"
      >
        <Icon className="size-4" aria-hidden />
      </button>
    </div>
  );
}
