import { useId, type ReactNode } from 'react';
import { Lock, Trash2 } from 'lucide-react';
import { buttonClass } from '../../adminStyles';

/** Page title, one-line description and the page's main actions. */
export function AdminPageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <header className="mb-5">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold">{title}</h1>
          {description && <p className="mt-1 text-sm text-charcoal/60">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold ${className}`}>
      {label}
    </span>
  );
}

/** A titled white panel. */
export function Panel({
  title,
  actions,
  children,
  className = '',
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-lg bg-white p-4 ring-1 ring-charcoal/10 sm:p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * Delete button that follows the delete rules: enabled when the record can be deleted, otherwise
 * locked with the reasons (tooltip, and read out by screen readers).
 */
export function DeleteButton({
  deletable,
  reasons,
  onDelete,
  label,
  compact,
}: {
  deletable: boolean;
  reasons: string[];
  onDelete: () => void;
  /** e.g. "Delete book". */
  label: string;
  /** Icon-only button for table rows. */
  compact?: boolean;
}) {
  const id = useId();
  const why = reasons.join('; ');
  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={onDelete}
          disabled={!deletable}
          aria-label={label}
          aria-describedby={deletable ? undefined : id}
          title={deletable ? label : `Cannot delete: ${why}`}
          className={`${buttonClass.icon} ${deletable ? 'hover:!bg-red-50 hover:!text-red-700' : ''}`}
        >
          {deletable ? <Trash2 size={16} /> : <Lock size={16} />}
        </button>
        {!deletable && (
          <span id={id} className="sr-only">
            Cannot delete: {why}
          </span>
        )}
      </>
    );
  }
  return (
    <div>
      <button type="button" onClick={onDelete} disabled={!deletable} className={buttonClass.danger}>
        {deletable ? <Trash2 size={16} /> : <Lock size={16} />} {label}
      </button>
      {!deletable && <p className="mt-1.5 text-xs text-charcoal/60">Cannot delete: {why}.</p>}
    </div>
  );
}
