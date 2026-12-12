"use client";
import { useId } from "react";

interface TextAreaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  error?: string;
  disabled?: boolean;
}

/** The multi-line partner of TextField. */
export default function TextArea({
  label,
  value,
  onChange,
  maxLength,
  error,
  disabled,
}: TextAreaProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-[var(--color-ink)]">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        rows={3}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`block w-full rounded-xl border bg-[var(--color-card)] p-3.5 text-sm text-[var(--color-ink)] focus:outline-none focus:ring-2 disabled:opacity-60 ${
          error
            ? "border-red-400 focus:ring-red-200"
            : "border-[var(--color-border)] focus:ring-[var(--color-gold)]/30"
        }`}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
