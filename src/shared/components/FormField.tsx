import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';

const controlClassName =
  'w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100';

function FieldShell({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-200"
      >
        {label}
      </label>
      {children}
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 text-sm text-red-600"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}

type SharedProps = { label: string; error?: string };
type TextFieldProps = SharedProps &
  Omit<ComponentPropsWithoutRef<'input'>, 'id'>;
type TextAreaFieldProps = SharedProps &
  Omit<ComponentPropsWithoutRef<'textarea'>, 'id'>;

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField({ label, error, className, ...props }, ref) {
    const id = useId();
    return (
      <FieldShell id={id} label={label} error={error}>
        <input
          {...props}
          id={id}
          ref={ref}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${controlClassName} ${className ?? ''}`}
        />
      </FieldShell>
    );
  }
);

export const TextAreaField = forwardRef<
  HTMLTextAreaElement,
  TextAreaFieldProps
>(function TextAreaField({ label, error, className, ...props }, ref) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error}>
      <textarea
        {...props}
        id={id}
        ref={ref}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlClassName} ${className ?? ''}`}
      />
    </FieldShell>
  );
});
