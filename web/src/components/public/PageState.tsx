import type { ReactNode } from "react";

interface PageStateProps {
  title: string;
  message: string;
  action?: ReactNode;
}

export function LoadingState({ title }: { title: string }) {
  return (
    <p
      aria-live="polite"
      className="border-y border-slate-300 py-8 text-sm text-slate-700"
      role="status"
    >
      Memuat {title.toLocaleLowerCase("id-ID")}...
    </p>
  );
}

export function EmptyState({ title, message }: PageStateProps) {
  return (
    <div className="border-y border-slate-300 py-8">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-700">{message}</p>
    </div>
  );
}

export function ErrorState({
  title,
  message,
  action,
}: PageStateProps) {
  return (
    <div
      aria-live="assertive"
      className="border-y border-red-800/40 bg-red-50 px-4 py-5 text-red-950"
      role="alert"
    >
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm leading-6">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionHeading({
  kicker,
  title,
  description,
}: {
  kicker?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-3xl">
      {kicker && (
        <p className="mb-3 text-xs font-bold tracking-[0.16em] text-emerald-900">
          {kicker}
        </p>
      )}
      <h2 className="font-serif text-3xl leading-tight text-slate-950 sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-700">
          {description}
        </p>
      )}
    </div>
  );
}
