import { forwardRef } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'framer-motion';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'outline-light';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  primary:
    'border border-champagne-400 bg-champagne-400 text-ink enabled:hover:border-champagne-300 enabled:hover:bg-champagne-300 enabled:hover:brightness-[1.04] enabled:hover:shadow-[0_10px_28px_rgba(199,167,122,0.22)] focus-visible:outline-champagne-400 disabled:border-champagne-200 disabled:bg-champagne-200 disabled:text-charcoal-400',
  secondary:
    'border border-ink bg-ink text-ivory-100 enabled:hover:border-charcoal-700 enabled:hover:bg-charcoal-700 enabled:hover:shadow-[0_10px_28px_rgba(16,16,16,0.16)] focus-visible:outline-champagne-400 disabled:border-charcoal-300 disabled:bg-charcoal-300 disabled:text-ivory-300',
  ghost:
    'border border-transparent bg-transparent text-charcoal enabled:hover:border-line enabled:hover:bg-ivory-200/70 enabled:hover:text-ink focus-visible:outline-champagne-400 disabled:text-muted disabled:hover:bg-transparent',
  danger:
    'border border-error bg-error text-white enabled:hover:border-error-dark enabled:hover:bg-error-dark focus-visible:outline-error disabled:border-error/40 disabled:bg-error/40',
  success:
    'border border-success bg-success text-white enabled:hover:border-success-dark enabled:hover:bg-success-dark focus-visible:outline-success disabled:border-success/40 disabled:bg-success/40',
  'outline-light':
    'border border-ivory-100/40 bg-transparent text-ivory-100 enabled:hover:border-champagne-400 enabled:hover:bg-champagne-400/10 enabled:hover:text-champagne-300 focus-visible:outline-champagne-400 disabled:border-hairline disabled:text-stone',
};

const sizeClasses: Record<Size, string> = {
  sm: 'min-h-10 px-5 py-2 text-[11px]',
  md: 'min-h-11 px-7 py-3 text-xs',
  lg: 'min-h-12 px-9 py-3.5 text-[13px]',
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
    'inline-flex items-center justify-center gap-2 rounded-full font-medium uppercase tracking-[0.16em]',
    'transition-[background-color,border-color,color,box-shadow,filter] duration-300 ease-out',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
    'disabled:cursor-not-allowed disabled:shadow-none',
    variantClasses[variant],
    sizeClasses[size],
    className,
  ].join(' ');
}

const MotionLink = motion.create(Link);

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
  const reduceMotion = useReducedMotion();
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      aria-label={ariaLabel}
      className={buttonClasses({ variant, size, className, children: null })}
      whileHover={reduceMotion || isDisabled ? undefined : { y: -1 }}
      whileTap={reduceMotion || isDisabled ? undefined : { y: 0, scale: 0.985 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </motion.button>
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
  const reduceMotion = useReducedMotion();

  return (
    <MotionLink
      to={to as never}
      params={params as never}
      className={buttonClasses({ variant, size, className, children: null })}
      whileHover={reduceMotion ? undefined : { y: -1 }}
      whileTap={reduceMotion ? undefined : { y: 0, scale: 0.985 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </MotionLink>
  );
}

type FieldProps = {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
};

const fieldLabelClasses =
  'mb-2 block text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal-700';
const fieldBaseClasses = [
  'w-full rounded-[2px] border bg-ivory-50 text-sm text-charcoal placeholder:text-muted/60',
  'transition-[border-color,background-color,box-shadow] duration-200 ease-out',
  'focus:border-champagne-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-champagne-400/25',
  'disabled:cursor-not-allowed disabled:bg-ivory-200/60 disabled:text-muted',
].join(' ');

function fieldBorderClass(error?: string) {
  return error ? 'border-error focus:border-error focus:ring-error/20' : 'border-line';
}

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
        <label htmlFor={inputId} className={fieldLabelClasses}>
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
        className={`min-h-11 px-4 py-3 ${fieldBaseClasses} ${fieldBorderClass(error)} ${className}`}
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
        <label htmlFor={inputId} className={fieldLabelClasses}>
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...props}
        className={`min-h-11 px-4 py-3 leading-relaxed ${fieldBaseClasses} ${fieldBorderClass(error)} ${className}`}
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
        <label htmlFor={inputId} className={fieldLabelClasses}>
          {label}
        </label>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...props}
          className={`min-h-11 appearance-none py-3 pl-4 pr-11 ${fieldBaseClasses} ${fieldBorderClass(error)} ${className}`}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-champagne-600"
          aria-hidden="true"
        />
      </div>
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
  return <p className="mt-1.5 text-xs text-error" role="alert">{message}</p>;
}
