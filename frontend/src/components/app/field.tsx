import type { FormikErrors, FormikTouched } from "formik";
import type { ReactNode } from "react";
import { FiArrowLeft as ArrowLeft } from "react-icons/fi";
import { FieldError, SubmitButton } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Place } from "@/lib/types";

/** HHMS's Input look, for native selects. */
export const selectClass =
  "h-11 w-full rounded-xl border border-border-strong bg-card px-4 text-sm text-foreground shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

type FormLike<T> = {
  values: T;
  touched: FormikTouched<T>;
  errors: FormikErrors<T>;
};

/** A label, the input given as children (its id must be `name`), and the error once touched. */
export function Field<T>({
  form,
  name,
  label,
  children,
}: {
  form: FormLike<T>;
  name: keyof T & string;
  label: string;
  children: ReactNode;
}) {
  const error = form.touched[name] ? form.errors[name] : undefined;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      <FieldError messages={typeof error === "string" ? [error] : undefined} />
    </div>
  );
}

/** The areas as <option>s, in id order, so the shop comes first. */
export function PlaceOptions({ places }: { places: Place[] }) {
  return (
    <>
      {places.map((place) => (
        <option key={place.id} value={place.id}>
          {place.name}
        </option>
      ))}
    </>
  );
}

/** "Back" and the submit button at the bottom of a dialog's form. */
export function DialogButtons({
  onClose,
  loading,
  label,
  icon,
}: {
  onClose: () => void;
  loading: boolean;
  label: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={onClose}>
        <ArrowLeft aria-hidden />
        Back
      </Button>
      <SubmitButton type="submit" loading={loading} animatedLabel={label}>
        {icon}
      </SubmitButton>
    </div>
  );
}
