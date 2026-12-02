"use client";

import Link from "next/link";
import { useState } from "react";
import { createClassAction } from "@/app/quan-ly/actions";
import { btnPrimary, cardClass, EmptyState, inputClass, Notice, PageHeader } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import type { ClassRow } from "@/lib/admin/service";

export function ClassListClient({ classes }: { classes: ClassRow[] }) {
  const [name, setName] = useState("");
  const create = useAdminAction();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ten_lop = name.trim();
    if (!ten_lop) return;
    create.run(() => createClassAction({ ten_lop }), {
      success: `Đã thêm lớp ${ten_lop}.`,
      onSuccess: () => setName(""),
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Lớp & Học sinh" />

      <form onSubmit={submit} className={`${cardClass} space-y-3`}>
        <label htmlFor="new-class" className="block font-semibold">
          Thêm lớp
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="new-class"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ví dụ: Lớp 11B - Toán"
            maxLength={100}
            className={inputClass}
          />
          <button type="submit" disabled={create.pending || !name.trim()} className={`${btnPrimary} shrink-0`}>
            {create.pending ? "Đang thêm…" : "Thêm"}
          </button>
        </div>
        <Notice error={create.error} success={create.success} />
      </form>

      {classes.length === 0 ? (
        <EmptyState>Chưa có lớp nào. Thêm lớp đầu tiên ở trên.</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {classes.map((c) => (
            <li key={c.ma_lop}>
              <Link href={`/quan-ly/lop/${c.ma_lop}`} className={`${cardClass} block hover:bg-slate-50`}>
                <span className="block text-lg font-semibold">{c.ten_lop}</span>
                <span className="text-sm text-slate-500">
                  {c.so_hs} học sinh · {c.so_buoi} buổi học
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
