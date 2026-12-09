import type { FormikErrors, FormikTouched } from "formik";
import type { ReactNode } from "react";
import { FiAlertCircle as AlertCircle, FiArrowLeft as ArrowLeft } from "react-icons/fi";
import { SubmitButton } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import type { Place } from "@/lib/types";

export const selectClass =
  "h-11 w-full rounded-xl border border-border-strong bg-card px-4 text-sm text-foreground shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

export function Field<T>({
  form,
  name,
  label,
  children,
}: {
  form: { touched: FormikTouched<T>; errors: FormikErrors<T> };
  name: keyof T & string;
  label: string;
  children: ReactNode;
}) {
  const error = form.touched[name] && form.errors[name];
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {typeof error === "string" && (
        <p className="mt-1 flex items-start gap-1 px-2 text-sm text-destructive" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

export const PlaceOptions = ({ places }: { places: Place[] }) =>
  places.map((place) => (
    <option key={place.id} value={place.id}>
      {place.name}
    </option>
  ));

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
