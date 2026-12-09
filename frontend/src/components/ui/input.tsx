import { useState, type ComponentProps } from "react";
import { FiEye as Eye, FiEyeOff as EyeOff } from "react-icons/fi";
import { cn } from "@/lib/utils";

const box =
  "w-full rounded-xl border border-border-strong bg-card px-4 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground/80 focus:border-primary focus:ring-4 focus:ring-primary/10";

export const selectClass = `h-11 ${box}`;

export const Input = ({ className, ...props }: ComponentProps<"input">) => (
  <input className={cn(selectClass, className)} {...props} />
);

export const Textarea = (props: ComponentProps<"textarea">) => (
  <textarea className={`min-h-28 py-3 ${box}`} {...props} />
);

export const Label = (props: ComponentProps<"label">) => (
  <label className="block p-2 text-sm font-semibold text-foreground" {...props} />
);

export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input
        type={shown ? "text" : "password"}
        className="pr-11 [&::-ms-reveal]:hidden"
        {...props}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-primary-tint hover:text-primary"
      >
        <Icon className="size-4" aria-hidden />
      </button>
    </div>
  );
}
