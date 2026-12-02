import Link from "next/link";
import type { ReactNode } from "react";

export const btnPrimary =
  "rounded-2xl bg-blue-600 px-5 py-3 font-semibold text-white active:bg-blue-700 disabled:bg-slate-300";
export const btnSecondary =
  "rounded-2xl bg-white px-4 py-3 font-medium text-slate-700 ring-1 ring-slate-300 active:bg-slate-100 disabled:opacity-40";
export const btnDanger =
  "rounded-2xl bg-white px-4 py-3 font-medium text-red-700 ring-1 ring-red-300 active:bg-red-50 disabled:opacity-40";
export const btnSmall =
  "rounded-xl bg-white px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-300 active:bg-slate-100 disabled:opacity-40";
export const btnSmallDanger =
  "rounded-xl bg-white px-3 py-2 text-sm font-medium text-red-700 ring-1 ring-red-200 active:bg-red-50 disabled:opacity-40";
export const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
export const cardClass = "rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200";

export function PageHeader({
  title,
  back,
  children,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="mb-4 space-y-2">
      {back && (
        <Link href={back.href} className="inline-block text-sm text-blue-700 underline">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 break-words text-2xl font-bold">{title}</h1>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

/** Thông báo lỗi (đỏ) hoặc thành công (xanh) cạnh form. */
export function Notice({ error, success }: { error?: string | null; success?: string | null }) {
  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-700">
        {success}
      </p>
    );
  }
  return null;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-white p-6 text-center text-slate-500 ring-1 ring-slate-200">{children}</p>;
}
