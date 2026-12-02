"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { createSessionAction, deleteSessionAction } from "@/app/quan-ly/actions";
import { CopyButton } from "@/components/admin/copy-button";
import {
  btnPrimary,
  btnSecondary,
  btnSmall,
  btnSmallDanger,
  cardClass,
  EmptyState,
  inputClass,
  Notice,
  PageHeader,
} from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import type { SessionRow } from "@/lib/admin/service";
import { formatVnDate } from "@/lib/domain/time";
import type { BaiHoc, BuoiHoc, Lop } from "@/lib/domain/types";
import { QrCode, QrOverlay } from "./qr-code";

const sessionUrl = (ma_buoi: string) => `${window.location.origin}/b/${ma_buoi}`;

export function SessionManagerClient({
  sessions,
  lop,
  baiHoc,
  today,
}: {
  sessions: SessionRow[];
  lop: Lop[];
  baiHoc: BaiHoc[];
  today: string;
}) {
  const create = useAdminAction();
  const rows = useAdminAction();
  const [maLop, setMaLop] = useState(lop[0]?.ma_lop ?? "");
  const [maBai, setMaBai] = useState(baiHoc[0]?.ma_bai ?? "");
  const [ngay, setNgay] = useState(today);
  const [created, setCreated] = useState<{ buoi: BuoiHoc; url: string } | null>(null);
  const [filter, setFilter] = useState("");
  const [qr, setQr] = useState<{ url: string; caption: string } | null>(null);
  const closeQr = useCallback(() => setQr(null), []);

  const tenLop = (ma: string) => lop.find((l) => l.ma_lop === ma)?.ten_lop ?? "";
  const tenBai = (ma: string) => baiHoc.find((b) => b.ma_bai === ma)?.tieu_de ?? "";
  const shown = filter ? sessions.filter((s) => s.ma_lop === filter) : sessions;
  const canCreate = lop.length > 0 && baiHoc.length > 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!maLop || !maBai || !ngay) return;
    create.run(() => createSessionAction({ ma_lop: maLop, ma_bai: maBai, ngay }), {
      onSuccess: (buoi) => setCreated({ buoi, url: sessionUrl(buoi.ma_buoi) }),
    });
  }

  function remove(s: SessionRow) {
    if (!window.confirm(`Xoá buổi học ngày ${formatVnDate(s.ngay)}? Dữ liệu điểm danh và kết quả vẫn được giữ.`)) return;
    rows.run(() => deleteSessionAction(s.ma_buoi), {
      success: "Đã xoá buổi học.",
      onSuccess: () => setCreated((c) => (c?.buoi.ma_buoi === s.ma_buoi ? null : c)),
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Buổi học" />

      {/* Tạo buổi học */}
      <section className={`${cardClass} space-y-3`}>
        <h2 className="font-semibold">Tạo buổi học</h2>
        {canCreate ? (
          <form onSubmit={submit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Lớp</span>
                <select value={maLop} onChange={(e) => setMaLop(e.target.value)} className={inputClass}>
                  {lop.map((l) => (
                    <option key={l.ma_lop} value={l.ma_lop}>
                      {l.ten_lop}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Bài học</span>
                <select value={maBai} onChange={(e) => setMaBai(e.target.value)} className={inputClass}>
                  {baiHoc.map((b) => (
                    <option key={b.ma_bai} value={b.ma_bai}>
                      {b.tieu_de}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Ngày</span>
                <input type="date" value={ngay} onChange={(e) => setNgay(e.target.value)} className={inputClass} />
              </label>
            </div>
            <button
              type="submit"
              disabled={create.pending || !maLop || !maBai || !ngay}
              className={`${btnPrimary} w-full sm:w-auto`}
            >
              {create.pending ? "Đang tạo…" : "Tạo buổi học"}
            </button>
            <Notice error={create.error} />
          </form>
        ) : (
          <div className="space-y-2 text-slate-600">
            <p>Cần có ít nhất một lớp và một bài học trước khi tạo buổi học.</p>
            <div className="flex flex-wrap gap-2">
              {lop.length === 0 && (
                <Link href="/quan-ly/lop" className={btnSecondary}>
                  Tạo lớp →
                </Link>
              )}
              {baiHoc.length === 0 && (
                <Link href="/quan-ly/bai-hoc" className={btnSecondary}>
                  Tạo bài học →
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Buổi vừa tạo */}
      {created && (
        <section className="space-y-4 rounded-2xl bg-blue-50 p-4 ring-2 ring-blue-600">
          <div>
            <p className="font-semibold text-blue-800">✅ Đã tạo buổi học — gửi link hoặc cho học sinh quét QR</p>
            <p className="text-sm text-slate-700">
              {tenLop(created.buoi.ma_lop)} · {tenBai(created.buoi.ma_bai)} · {formatVnDate(created.buoi.ngay)}
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <QrCode value={created.url} className="w-56 self-center rounded-xl bg-white p-2 sm:self-start" />
            <div className="min-w-0 flex-1 space-y-3">
              <p className="break-all rounded-xl bg-white px-3 py-3 font-mono text-lg">{created.url}</p>
              <div className="flex flex-wrap gap-2">
                <CopyButton getText={() => created.url} label="Copy" className={btnPrimary} />
                <a href={created.url} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
                  Mở link
                </a>
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() => setQr({ url: created.url, caption: tenLop(created.buoi.ma_lop) })}
                >
                  Chiếu QR toàn màn hình
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Danh sách */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Danh sách buổi học</h2>
          {lop.length > 0 && (
            <select
              aria-label="Lọc theo lớp"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2"
            >
              <option value="">Tất cả lớp</option>
              {lop.map((l) => (
                <option key={l.ma_lop} value={l.ma_lop}>
                  {l.ten_lop}
                </option>
              ))}
            </select>
          )}
        </div>
        <Notice error={rows.error} success={rows.success} />
        {shown.length === 0 ? (
          <EmptyState>Chưa có buổi học nào.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {shown.map((s) => (
              <li key={s.ma_buoi} className={`${cardClass} flex flex-col gap-3 sm:flex-row sm:items-center`}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {formatVnDate(s.ngay)} · {s.ten_lop}
                  </p>
                  <p className="text-sm text-slate-600">{s.tieu_de_bai}</p>
                  <p className="text-sm text-slate-500">
                    Có mặt {s.so_co_mat}/{s.si_so}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <CopyButton getText={() => sessionUrl(s.ma_buoi)} />
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() => setQr({ url: sessionUrl(s.ma_buoi), caption: `${s.ten_lop} · ${formatVnDate(s.ngay)}` })}
                  >
                    QR
                  </button>
                  <button
                    type="button"
                    disabled={rows.pending}
                    onClick={() => remove(s)}
                    className={btnSmallDanger}
                  >
                    Xoá
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {qr && <QrOverlay url={qr.url} caption={qr.caption} onClose={closeQr} />}
    </div>
  );
}
