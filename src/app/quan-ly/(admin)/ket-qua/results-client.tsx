"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { btnSecondary, EmptyState, inputClass, PageHeader } from "@/components/admin/ui";
import { ALL_SESSIONS, type ResultRow, type ResultsData } from "@/lib/admin/reports";
import { formatDiem } from "@/lib/domain/results";
import { formatVnDate, formatVnDateTime } from "@/lib/domain/time";
import { ResultDetail } from "./result-detail";

const COLS = 6;
const th = "border-b border-slate-200 px-3 py-2 text-left font-semibold";
const td = "border-b border-slate-200 px-3 py-2";
/** Cột tên dính trái khi bảng cuộn ngang (điện thoại); nền phải khớp màu dòng. */
const stickyName = "sticky left-0 z-10";

export function ResultsClient({ data }: { data: ResultsData }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const allSessions = data.ma_buoi === ALL_SESSIONS;

  function go(params: Record<string, string>) {
    router.push(`/quan-ly/ket-qua?${new URLSearchParams(params).toString()}`);
  }

  const exportHref = `/api/quan-ly/xuat/ket-qua?${new URLSearchParams({
    lop: data.ma_lop,
    buoi: data.ma_buoi,
    bt: data.ma_bt,
  }).toString()}`;

  if (data.lop.length === 0) {
    return (
      <div className="space-y-4">
        <PageHeader title="Kết quả" />
        <EmptyState>
          Chưa có lớp nào.{" "}
          <Link href="/quan-ly/lop" className="font-medium text-blue-700 underline">
            Tạo lớp →
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Kết quả">
        {data.ma_bt && (
          <a className={btnSecondary} href={exportHref}>
            Xuất Excel
          </a>
        )}
      </PageHeader>

      {/* Bộ lọc: Lớp -> Buổi -> Bài tập */}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block space-y-1">
          <span className="text-sm font-medium text-slate-700">Lớp</span>
          <select value={data.ma_lop} onChange={(e) => go({ lop: e.target.value })} className={inputClass}>
            {data.lop.map((l) => (
              <option key={l.ma_lop} value={l.ma_lop}>
                {l.ten_lop}
              </option>
            ))}
          </select>
        </label>
        {data.buoi.length > 0 && (
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Buổi học</span>
            <select
              value={data.ma_buoi}
              onChange={(e) => go({ lop: data.ma_lop, buoi: e.target.value })}
              className={inputClass}
            >
              <option value={ALL_SESSIONS}>Tất cả buổi</option>
              {data.buoi.map((b) => (
                <option key={b.ma_buoi} value={b.ma_buoi}>
                  {formatVnDate(b.ngay)} · {b.tieu_de_bai}
                </option>
              ))}
            </select>
          </label>
        )}
        {data.baiTap.length > 0 && (
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Bài tập</span>
            <select
              value={data.ma_bt}
              onChange={(e) => go({ lop: data.ma_lop, buoi: data.ma_buoi, bt: e.target.value })}
              className={inputClass}
            >
              {data.baiTap.map((t) => (
                <option key={t.ma_bt} value={t.ma_bt}>
                  {t.ten}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {data.buoi.length === 0 ? (
        <EmptyState>
          Lớp này chưa có buổi học nào.{" "}
          <Link href="/quan-ly/buoi-hoc" className="font-medium text-blue-700 underline">
            Tạo buổi học →
          </Link>
        </EmptyState>
      ) : !data.ma_bt ? (
        <EmptyState>
          {allSessions ? "Các bài học của lớp này chưa có bài tập." : "Bài học của buổi này chưa có bài tập."}
        </EmptyState>
      ) : data.rows.length === 0 ? (
        <EmptyState>Lớp này chưa có học sinh nào.</EmptyState>
      ) : (
        <>
          <p>
            Đã nộp{" "}
            <strong className="tabular-nums">
              {data.so_da_nop}/{data.si_so}
            </strong>{" "}
            học sinh
          </p>
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            <table className="min-w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr>
                  <th scope="col" className={`${th} ${stickyName} bg-white`}>
                    Học sinh
                  </th>
                  <th scope="col" className={`${th} text-center`}>
                    Số lần
                  </th>
                  <th scope="col" className={`${th} text-center`}>
                    Cao nhất
                  </th>
                  <th scope="col" className={`${th} text-center`}>
                    Gần nhất
                  </th>
                  <th scope="col" className={th}>
                    Nộp lần cuối
                  </th>
                  <th scope="col" className={th}>
                    <span className="sr-only">Chi tiết</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => {
                  const isOpen = open === r.ma_hs && r.so_lan > 0;
                  return (
                    <Fragment key={r.ma_hs}>
                      <Row
                        row={r}
                        isOpen={isOpen}
                        onToggle={() => setOpen((o) => (o === r.ma_hs ? null : r.ma_hs))}
                      />
                      {isOpen && (
                        <tr>
                          <td colSpan={COLS} className="border-b border-slate-200 bg-slate-50 p-0">
                            {/* Dính trái + rộng tối đa bằng màn hình để đọc được khi bảng cuộn ngang */}
                            <div className="sticky left-0 max-w-[calc(100vw-2rem)] p-3">
                              <ResultDetail
                                key={`${data.ma_bt}|${data.ma_buoi}|${r.ma_hs}`}
                                row={r}
                                cauHoi={data.cauHoi}
                                allSessions={allSessions}
                              />
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function Row({ row: r, isOpen, onToggle }: { row: ResultRow; isOpen: boolean; onToggle: () => void }) {
  const done = r.so_lan > 0;
  const name = (
    <>
      {r.ho_ten}
      {r.da_xoa && <span className="text-xs text-slate-400"> (đã xoá)</span>}
    </>
  );

  if (!done) {
    return (
      <tr className="bg-amber-50">
        <th
          scope="row"
          className={`${td} ${stickyName} bg-amber-50 text-left font-medium ${r.da_xoa ? "text-slate-400" : ""}`}
        >
          {name}
        </th>
        <td className={`${td} text-center text-slate-400`}>—</td>
        <td className={`${td} text-center text-slate-400`}>—</td>
        <td className={`${td} text-center text-slate-400`}>—</td>
        <td className={`${td} font-medium text-orange-600`}>Chưa nộp</td>
        <td className={td} />
      </tr>
    );
  }

  return (
    <tr onClick={onToggle} className={`cursor-pointer ${isOpen ? "bg-blue-50" : "active:bg-slate-50"}`}>
      <th
        scope="row"
        className={`border-b border-slate-200 p-0 text-left font-medium ${stickyName} ${isOpen ? "bg-blue-50" : "bg-white"}`}
      >
        {/* Click lan lên <tr>; nút để dùng được bằng bàn phím */}
        <button
          type="button"
          aria-expanded={isOpen}
          className={`min-h-11 w-full px-3 py-2 text-left ${r.da_xoa ? "text-slate-400" : ""}`}
        >
          {name}
        </button>
      </th>
      <td className={`${td} text-center tabular-nums`}>{r.so_lan}</td>
      <td className={`${td} text-center tabular-nums`}>{r.cao_nhat !== null ? formatDiem(r.cao_nhat) : "—"}</td>
      <td className={`${td} text-center tabular-nums`}>
        {r.gan_nhat !== null ? formatDiem(r.gan_nhat) : "—"}
        {r.so_cau_dung_gan_nhat !== null && r.tong_so_cau_gan_nhat !== null && (
          <span className="block text-xs text-slate-500">
            ({r.so_cau_dung_gan_nhat}/{r.tong_so_cau_gan_nhat} câu)
          </span>
        )}
      </td>
      <td className={`${td} tabular-nums`}>{r.lan_cuoi ? formatVnDateTime(r.lan_cuoi) : "—"}</td>
      <td className={`${td} text-slate-400`} aria-hidden>
        <span className={`inline-block transition-transform ${isOpen ? "rotate-90" : ""}`}>›</span>
      </td>
    </tr>
  );
}
