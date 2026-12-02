"use client";

import Link from "next/link";
import type { ReviewItem } from "@/lib/domain/reveal";

export function ReviewList({ items }: { items: ReviewItem[] }) {
  return (
    <ol className="space-y-4">
      {items.map((item) => (
        <li key={item.thu_tu} className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="font-semibold">
            {item.dung ? "✅" : "❌"} Câu {item.thu_tu}:{" "}
            <span className="whitespace-pre-line font-normal">{item.noi_dung}</span>
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {item.options.map((o) => {
              const isAnswer = o.key === item.dap_an;
              const isWrongChoice = o.key === item.chon && !isAnswer;
              return (
                <li
                  key={o.key}
                  className={isAnswer ? "font-semibold text-green-700" : isWrongChoice ? "text-red-700 line-through" : "text-slate-600"}
                >
                  {o.key}. {o.text}
                  {isAnswer ? " ✓" : ""}
                  {isWrongChoice ? " (bạn chọn)" : ""}
                </li>
              );
            })}
          </ul>
          {item.chon === null && <p className="mt-1 text-sm text-amber-700">Bạn bỏ trống câu này.</p>}
        </li>
      ))}
    </ol>
  );
}

export interface ResultData {
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  review: ReviewItem[] | null;
  con_lai: number | null;
}

export function ResultView({ result, maBuoi, onRetry }: { result: ResultData; maBuoi: string; onRetry: () => void }) {
  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-sm text-slate-500">Điểm của bạn</p>
        <p className="text-5xl font-bold text-blue-700">
          {result.diem}
          <span className="text-2xl text-slate-400">/10</span>
        </p>
        <p className="mt-2 text-slate-600">
          Đúng {result.so_cau_dung}/{result.tong_so_cau} câu
        </p>
      </div>

      {result.review ? (
        <ReviewList items={result.review} />
      ) : (
        <p className="text-center text-slate-500">Bài này không hiển thị đáp án.</p>
      )}

      <div className="space-y-3">
        {result.con_lai === 0 ? (
          <p className="text-center text-slate-500">Bạn đã dùng hết lượt làm bài này.</p>
        ) : (
          <button
            type="button"
            onClick={onRetry}
            className="w-full rounded-2xl bg-blue-600 py-4 text-lg font-semibold text-white"
          >
            Làm lại{result.con_lai !== null ? ` (còn ${result.con_lai} lượt)` : ""}
          </button>
        )}
        <Link href={`/b/${maBuoi}`} className="block w-full rounded-2xl border border-slate-300 bg-white py-4 text-center text-lg">
          Về trang bài học
        </Link>
      </div>
    </section>
  );
}
