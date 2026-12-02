"use client";

import { useState } from "react";
import type { ResultRow } from "@/lib/admin/reports";
import { formatDiem } from "@/lib/domain/results";
import { formatVnDate, formatVnDateTime } from "@/lib/domain/time";
import type { CauHoi } from "@/lib/domain/types";

/** Chi tiết từng câu của một học sinh; chọn được từng lần nộp (mặc định lần cuối). */
export function ResultDetail({
  row,
  cauHoi,
  allSessions,
}: {
  row: ResultRow;
  cauHoi: CauHoi[];
  allSessions: boolean;
}) {
  const [index, setIndex] = useState(row.attempts.length - 1);
  const attempt = row.attempts[Math.min(index, row.attempts.length - 1)];
  if (!attempt) return null;
  const details = [...attempt.chi_tiet].sort((a, b) => a.thu_tu - b.thu_tu);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn lần nộp">
        {row.attempts.map((a, i) => {
          const active = a === attempt;
          return (
            <button
              key={`${a.lan_thu}-${a.thoi_gian}`}
              type="button"
              aria-pressed={active}
              onClick={() => setIndex(i)}
              className={`min-h-11 rounded-xl px-3 py-2 text-left text-sm font-medium ${
                active ? "bg-blue-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-300 active:bg-slate-100"
              }`}
            >
              Lần {a.lan_thu} · {formatDiem(a.diem)} điểm · {formatVnDateTime(a.thoi_gian)}
              {allSessions && a.ngay_buoi ? ` · buổi ${formatVnDate(a.ngay_buoi)}` : ""}
            </button>
          );
        })}
      </div>

      <ol className="space-y-2">
        {details.map((d) => {
          const q = cauHoi.find((c) => c.thu_tu === d.thu_tu);
          return (
            <li
              key={d.thu_tu}
              className={`space-y-1 rounded-xl border-2 bg-white p-3 text-sm ${
                d.dung ? "border-green-300" : "border-red-300"
              }`}
            >
              <p className="break-words font-medium">
                Câu {d.thu_tu}:{" "}
                {q ? q.noi_dung : <span className="italic text-slate-500">(câu này đã bị xoá khỏi bài)</span>}
              </p>
              <p className="break-words text-slate-700">
                {d.chon ? `Em chọn: ${d.chon}.${q ? ` ${q[d.chon]}` : ""}` : "Bỏ trống"}
              </p>
              <p className={`font-semibold ${d.dung ? "text-green-700" : "text-red-700"}`}>
                {d.dung ? "✓ Đúng" : "✗ Sai"}
              </p>
              {!d.dung && q && (
                <p className="break-words text-slate-700">
                  Đáp án đúng: {q.dap_an}. {q[q.dap_an]}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <p className="text-xs text-slate-500">Đúng/sai được chấm lúc nộp. Nội dung câu hỏi hiển thị theo bản hiện tại.</p>
    </div>
  );
}
