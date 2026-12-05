import { useId } from "react";
import { cn } from "@/lib/cn";

interface FormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  className?: string;
  children: (props: { id: string; describedBy?: string; invalid: boolean }) => React.ReactNode;
}

/**
 * Accessible form field wrapper: visible label, required marker, helper text,
 * and `role="alert"` error message linked via `aria-describedby`.
 */
export function FormField({ label, required, hint, error, className, children }: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = error ? errId : hint ? hintId : undefined;

  return (
    <div className={cn("block", className)}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-soft">
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-kumkum">
            *
          </span>
        )}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="mt-1 text-xs font-medium text-kumkum">
          {error}
        </p>
      )}
    </div>
  );
}
