import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { Link } from '@tanstack/react-router';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline-light';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-charcoal text-ivory-100 hover:bg-charcoal-800 focus-visible:outline-champagne-400 disabled:bg-charcoal-300 disabled:text-ivory-300',
  secondary:
    'bg-champagne-400 text-charcoal hover:bg-champagne-300 focus-visible:outline-champagne-600 disabled:bg-champagne-200 disabled:text-charcoal-400',
  ghost:
    'bg-transparent text-charcoal hover:bg-ivory-200 focus-visible:outline-champagne-400 disabled:text-muted disabled:hover:bg-transparent',
  danger:
    'bg-error text-white hover:bg-error-dark focus-visible:outline-error disabled:bg-error/40',
  success:
    'bg-success text-white hover:bg-success-dark focus-visible:outline-success disabled:bg-success/40',
  'outline-light':
    'border border-ivory-100/60 bg-transparent text-ivory-100 hover:bg-ivory-100/10 focus-visible:outline-ivory-100',
};

const sizeClasses: Record<Size, string> = {
  sm: 'min-h-10 px-4 py-2 text-xs',
  md: 'min-h-11 px-6 py-3 text-sm',
  lg: 'min-h-12 px-8 py-3.5 text-sm',
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  className?: string;
  children: React.ReactNode;
}

function buttonClasses({ variant = 'primary', size = 'md', className = '' }: BaseProps) {
  return [
    'inline-flex items-center justify-center gap-2 rounded-full font-medium uppercase tracking-wide2',
    'transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
    'disabled:cursor-not-allowed',
    variantClasses[variant],
    sizeClasses[size],
    className,
  ].join(' ');
}

export function Button({
  variant,
  size,
  loading,
  className,
  children,
  type = 'button',
  onClick,
  disabled,
  ariaLabel,
}: BaseProps & {
  type?: 'button' | 'submit';
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      className={buttonClasses({ variant, size, className, children: null })}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  to,
  params,
}: BaseProps & { to: string; params?: Record<string, string> }) {
  return (
    <Link
      to={to as never}
      params={params as never}
      className={buttonClasses({ variant, size, className, children: null })}
    >
      {children}
    </Link>
  );
}

type FieldProps = {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
};

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & FieldProps
>(function Input({ label, error, hint, className = '', containerClassName = '', id, ...props }, ref) {
  const inputId = id ?? props.name;
  const hintId = inputId ? `${inputId}-hint` : undefined;
  const errorId = inputId ? `${inputId}-error` : undefined;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`block ${containerClassName}`}>
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-charcoal-700">
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
        className={`min-h-11 w-full rounded-xl border bg-white px-4 py-3 text-sm text-charcoal placeholder:text-muted/70 transition-colors
          focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200
          disabled:cursor-not-allowed disabled:bg-ivory-200/70 disabled:text-muted
          ${error ? 'border-error focus:ring-error/10' : 'border-line'} ${className}`}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-error" role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
    </div>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps
>(function Textarea({ label, error, hint, className = '', containerClassName = '', id, ...props }, ref) {
  const inputId = id ?? props.name;
  const hintId = inputId ? `${inputId}-hint` : undefined;
  const errorId = inputId ? `${inputId}-error` : undefined;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`block ${containerClassName}`}>
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-charcoal-700">
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
        className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-charcoal placeholder:text-muted/70 transition-colors
          focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200
          disabled:cursor-not-allowed disabled:bg-ivory-200/70 disabled:text-muted
          ${error ? 'border-error focus:ring-error/10' : 'border-line'} ${className}`}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-error" role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
    </div>
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & FieldProps
>(function Select({ label, error, hint, className = '', containerClassName = '', id, children, ...props }, ref) {
  const inputId = id ?? props.name;
  const hintId = inputId ? `${inputId}-hint` : undefined;
  const errorId = inputId ? `${inputId}-error` : undefined;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`block ${containerClassName}`}>
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-charcoal-700">
          {label}
        </label>
      ) : null}
      <select
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
        className={`min-h-11 w-full appearance-none rounded-xl border bg-white px-4 py-3 text-sm text-charcoal transition-colors
          focus:border-champagne-400 focus:outline-none focus:ring-2 focus:ring-champagne-200
          disabled:cursor-not-allowed disabled:bg-ivory-200/70 disabled:text-muted
          ${error ? 'border-error focus:ring-error/10' : 'border-line'} ${className}`}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-error" role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      )}
    </div>
  );
});

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-error" role="alert">{message}</p>;
}

