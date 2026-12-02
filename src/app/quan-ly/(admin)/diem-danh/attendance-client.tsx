"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setAttendanceAction } from "@/app/quan-ly/actions";
import { btnSecondary, EmptyState, inputClass, Notice, PageHeader } from "@/components/admin/ui";
import type { AttendancePageData } from "@/lib/admin/reports";
import type { ActionResult } from "@/lib/admin/result";
import { attendanceKey } from "@/lib/domain/attendance";
import { formatVnMonth, shiftMonth } from "@/lib/domain/time";

/** "2026-12-07" -> "07/12" */
const dayMonth = (ngay: string) => `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}`;

const navBtn = `${btnSecondary} inline-flex min-h-11 min-w-11 items-center justify-center`;
const cellBox = "mx-auto flex size-11 items-center justify-center rounded-lg text-lg font-bold";
const cellOn = "bg-green-600 text-white";
const cellOff = "bg-white text-transparent ring-1 ring-inset ring-slate-300";

export function AttendanceClient({ data, currentMonth }: { data: AttendancePageData; currentMonth: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const { ma_lop, thang, grid } = data;
  // Ghi đè tạm, gắn với bản dữ liệu server lúc bấm (`snap`): khi router.refresh mang về bản mới
  // thì bỏ qua -> server luôn thắng, không bao giờ hiện lại ✓ cũ.
  const [overrides, setOverrides] = useState<Record<string, { value: boolean; snap: typeof grid }>>({});
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  function go(lop: string, month: string) {
    const qs = new URLSearchParams({ lop, thang: month });
    router.push(`/quan-ly/diem-danh?${qs.toString()}`);
  }

  function shown(key: string, server: boolean): boolean {
    const o = overrides[key];
    return o && (saving.has(key) || o.snap === grid) ? o.value : server;
  }

  function toggle(ma_buoi: string, ma_hs: string, server: boolean) {
    const key = attendanceKey(ma_buoi, ma_hs);
    if (saving.has(key)) return;
    const next = !shown(key, server);
    setError(null);
    setOverrides((o) => {
      // Bỏ các ghi đè đã cũ (thuộc bản dữ liệu trước) cho gọn
      const kept = Object.fromEntries(Object.entries(o).filter(([k, v]) => v.snap === grid || saving.has(k)));
      return { ...kept, [key]: { value: next, snap: grid } };
    });
    setSaving((s) => new Set(s).add(key));
    startTransition(async () => {
      let res: ActionResult<null>;
      try {
        res = await setAttendanceAction({ ma_buoi, ma_hs, co_mat: next });
      } catch {
        res = { ok: false, error: "Không kết nối được máy chủ, vui lòng thử lại." };
      }
      setSaving((s) => {
        const n = new Set(s);
        n.delete(key);
        return n;
      });
      if (!res.ok) {
        setError(res.error);
        setOverrides((o) => {
          const rest = { ...o };
          delete rest[key];
          return rest;
        });
        return;
      }
      router.refresh();
    });
  }

  if (!grid) {
    return (
      <div className="space-y-4">
        <PageHeader title="Điểm danh" />
        <EmptyState>
          Chưa có lớp nào.{" "}
          <Link href="/quan-ly/lop" className="font-medium text-blue-700 underline">
            Tạo lớp →
          </Link>
        </EmptyState>
      </div>
    );
  }

  const { sessions } = grid;
  // Giá trị đang hiển thị (tính cả ghi đè tạm) để tổng khớp ngay khi bấm
  const rows = grid.rows.map((r) => {
    const cells = sessions.map((s, j) => shown(attendanceKey(s.ma_buoi, r.ma_hs), r.cells[j]));
    return { ...r, serverCells: r.cells, cells, tong: cells.filter(Boolean).length };
  });
  const tongTheoBuoi = sessions.map((_, j) => rows.filter((r) => r.cells[j]).length);

  const exportHref = `/api/quan-ly/xuat/diem-danh?${new URLSearchParams({ lop: ma_lop, thang }).toString()}`;

  return (
    <div className="space-y-4">
      <PageHeader title="Điểm danh">
        <a className={btnSecondary} href={exportHref}>
          Xuất Excel
        </a>
      </PageHeader>

      {/* Thanh chọn lớp + tháng */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block space-y-1 sm:w-64">
          <span className="text-sm font-medium text-slate-700">Lớp</span>
          <select value={ma_lop} onChange={(e) => go(e.target.value, thang)} className={inputClass}>
            {data.lop.map((l) => (
              <option key={l.ma_lop} value={l.ma_lop}>
                {l.ten_lop}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => go(ma_lop, shiftMonth(thang, -1))}
            className={navBtn}
            aria-label="Tháng trước"
          >
            ‹
          </button>
          <span className="min-w-32 text-center font-bold">{formatVnMonth(thang)}</span>
          <button
            type="button"
            onClick={() => go(ma_lop, shiftMonth(thang, 1))}
            className={navBtn}
            aria-label="Tháng sau"
          >
            ›
          </button>
          {thang !== currentMonth && (
            <button type="button" onClick={() => go(ma_lop, currentMonth)} className={navBtn}>
              Tháng này
            </button>
          )}
        </div>
      </div>

      {sessions.length === 0 ? (
        <EmptyState>
          Tháng này lớp chưa có buổi học nào.{" "}
          <Link href="/quan-ly/buoi-hoc" className="font-medium text-blue-700 underline">
            Tạo buổi học →
          </Link>
        </EmptyState>
      ) : (
        <>
          <p className="text-sm text-slate-600">Bấm vào ô để điểm danh hoặc bỏ điểm danh giúp học sinh.</p>
          <Notice error={error} />
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <table className="min-w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-10 border-b border-r border-slate-200 bg-white px-3 py-2 text-left font-semibold"
                  >
                    Học sinh
                  </th>
                  {sessions.map((s) => (
                    <th
                      key={s.ma_buoi}
                      scope="col"
                      title={s.tieu_de_bai}
                      className="border-b border-slate-200 px-1 py-2 text-center font-semibold tabular-nums"
                    >
                      {dayMonth(s.ngay)}
                    </th>
                  ))}
                  <th scope="col" className="border-b border-l border-slate-200 px-3 py-2 text-center font-semibold">
                    Tổng
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.ma_hs}>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 min-w-32 max-w-44 border-b border-r border-slate-200 bg-white px-3 py-1 text-left font-medium"
                    >
                      {r.da_xoa ? (
                        <span className="text-slate-400">
                          {r.ho_ten} <span className="text-xs">(đã xoá)</span>
                        </span>
                      ) : (
                        r.ho_ten
                      )}
                    </th>
                    {sessions.map((s, j) => {
                      const key = attendanceKey(s.ma_buoi, r.ma_hs);
                      const on = r.cells[j];
                      const label = `${r.ho_ten} – ${dayMonth(s.ngay)}: ${on ? "có mặt" : "vắng"}`;
                      return (
                        <td key={s.ma_buoi} className="border-b border-slate-200 p-1 text-center">
                          {r.da_xoa ? (
                            <span
                              role="img"
                              aria-label={label}
                              className={`${cellBox} opacity-50 ${on ? cellOn : cellOff}`}
                            >
                              ✓
                            </span>
                          ) : (
                            <button
                              type="button"
                              aria-pressed={on}
                              aria-label={label}
                              onClick={() => toggle(s.ma_buoi, r.ma_hs, r.serverCells[j])}
                              className={`${cellBox} active:scale-95 ${on ? cellOn : cellOff} ${
                                saving.has(key) ? "opacity-60" : ""
                              }`}
                            >
                              ✓
                            </button>
                          )}
                        </td>
                      );
                    })}
                    <td className="border-b border-l border-slate-200 px-3 py-1 text-center font-semibold tabular-nums">
                      {r.tong}/{sessions.length}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-3 py-2 text-left font-semibold"
                  >
                    Có mặt
                  </th>
                  {tongTheoBuoi.map((n, j) => (
                    <td key={sessions[j].ma_buoi} className="bg-slate-50 px-1 py-2 text-center font-semibold tabular-nums">
                      {n}
                    </td>
                  ))}
                  <td className="border-l border-slate-200 bg-slate-50" />
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-sm text-slate-500">✓ = có mặt (học sinh tự điểm danh hoặc thầy cô tick)</p>
        </>
      )}
    </div>
  );
}
