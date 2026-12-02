"use client";

import Link from "next/link";
import { CopyButton } from "@/components/admin/copy-button";
import { btnPrimary, btnSmall, cardClass, EmptyState, PageHeader } from "@/components/admin/ui";
import type { Overview, OverviewSession } from "@/lib/admin/reports";
import { formatVnDate } from "@/lib/domain/time";

/** Nút nhỏ nhưng vùng bấm vẫn ≥ 44px. */
const smallTap = `${btnSmall} inline-flex min-h-11 items-center justify-center`;

const STEPS = [
  { href: "/quan-ly/lop", label: "Tạo lớp & thêm học sinh" },
  { href: "/quan-ly/bai-hoc", label: "Soạn bài học & bài tập" },
  { href: "/quan-ly/buoi-hoc", label: "Tạo buổi học & gửi link cho học sinh" },
];

export function OverviewClient({ overview, today }: { overview: Overview; today: string }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Tổng quan">
        <Link href="/quan-ly/buoi-hoc" className={btnPrimary}>
          + Tạo buổi học
        </Link>
      </PageHeader>

      {!overview.co_lop ? (
        <section className={`${cardClass} space-y-3`}>
          <h2 className="text-lg font-semibold">Chào mừng thầy cô! Bắt đầu trong 3 bước</h2>
          <ol className="space-y-2">
            {STEPS.map((step, i) => (
              <li key={step.href}>
                <Link
                  href={step.href}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 ring-1 ring-slate-200 active:bg-slate-100"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="font-medium">{step.label}</span>
                  <span aria-hidden className="ml-auto text-slate-400">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <>
          <Section title={`Hôm nay · ${formatVnDate(today)}`}>
            {overview.hom_nay.length === 0 ? (
              <EmptyState>Hôm nay không có buổi học nào.</EmptyState>
            ) : (
              <SessionList sessions={overview.hom_nay} />
            )}
          </Section>

          {overview.sap_toi.length > 0 && (
            <Section title="Sắp tới">
              <SessionList sessions={overview.sap_toi} />
            </Section>
          )}

          <Section title="Gần đây">
            {overview.gan_day.length === 0 ? (
              <EmptyState>Chưa có buổi học nào trước hôm nay.</EmptyState>
            ) : (
              <SessionList sessions={overview.gan_day} />
            )}
          </Section>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function SessionList({ sessions }: { sessions: OverviewSession[] }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {sessions.map((s) => (
        <li key={s.ma_buoi}>
          <SessionCard s={s} />
        </li>
      ))}
    </ul>
  );
}

function SessionCard({ s }: { s: OverviewSession }) {
  return (
    <article className={`${cardClass} space-y-3`}>
      <div className="min-w-0">
        <p className="break-words font-semibold">
          {formatVnDate(s.ngay)} · {s.ten_lop}
        </p>
        <p className="break-words text-sm text-slate-600">{s.tieu_de_bai}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Có mặt" value={`${s.so_co_mat}/${s.si_so}`} />
        {s.so_bai_tap === 0 ? (
          <div className="flex items-center justify-center rounded-xl bg-slate-50 p-3 text-center text-sm text-slate-500">
            Không có bài tập
          </div>
        ) : (
          <Stat label="Đã nộp bài" value={`${s.so_da_nop}/${s.si_so}`} />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyButton getText={() => `${window.location.origin}/b/${s.ma_buoi}`} className={smallTap} />
        <Link href={`/quan-ly/diem-danh?lop=${s.ma_lop}&thang=${s.ngay.slice(0, 7)}`} className={smallTap}>
          Điểm danh
        </Link>
        <Link href={`/quan-ly/ket-qua?lop=${s.ma_lop}&buoi=${s.ma_buoi}`} className={smallTap}>
          Kết quả
        </Link>
      </div>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 text-center">
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
    </div>
  );
}
