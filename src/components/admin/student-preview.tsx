"use client";

import { useEffect, useState } from "react";
import { QuestionView } from "@/components/question-view";
import type { PublicQuestion } from "@/lib/domain/reveal";
import type { Option } from "@/lib/domain/types";
import { OPTIONS } from "@/lib/domain/types";
import { btnPrimary, btnSecondary } from "./ui";

export interface PreviewQuestion {
  noi_dung: string;
  A: string;
  B: string;
  C: string;
  D: string;
  dap_an: Option;
}

/** Xem trước bài tập như học sinh: chọn đáp án hiện đúng/sai ngay, chỉ cục bộ. */
export function StudentPreview({
  title,
  questions,
  onClose,
}: {
  title: string;
  questions: PreviewQuestion[];
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Option>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const total = questions.length;
  const i = Math.min(index, Math.max(0, total - 1));
  const q = questions[i];
  const pub: PublicQuestion | null = q
    ? {
        thu_tu: i + 1,
        noi_dung: q.noi_dung,
        options: OPTIONS.filter((k) => q[k].trim() !== "").map((k) => ({ key: k, text: q[k] })),
      }
    : null;
  const selected = answers[i];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước như học sinh"
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/50 sm:items-center sm:p-4"
    >
      <div className="flex max-h-dvh w-full max-w-xl flex-col overflow-y-auto bg-slate-50 sm:rounded-2xl">
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-slate-500">Xem trước như học sinh</p>
            <p className="truncate font-bold">{title || "(chưa có tên)"}</p>
          </div>
          <button type="button" className={btnSecondary} onClick={onClose}>
            Đóng
          </button>
        </div>
        <div className="space-y-6 px-4 py-6">
          {pub ? (
            <>
              <QuestionView
                question={pub}
                index={i}
                total={total}
                selected={selected}
                feedback={selected ? { dung: selected === q.dap_an, dap_an: q.dap_an } : undefined}
                onSelect={(o) => setAnswers((a) => ({ ...a, [i]: o }))}
              />
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className={btnSecondary} disabled={i === 0} onClick={() => setIndex(i - 1)}>
                  ◀ Câu trước
                </button>
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={i >= total - 1}
                  onClick={() => setIndex(i + 1)}
                >
                  Câu sau ▶
                </button>
              </div>
              <button
                type="button"
                className="w-full text-center text-sm text-slate-600 underline"
                onClick={() => {
                  setAnswers({});
                  setIndex(0);
                }}
              >
                Làm lại từ đầu
              </button>
            </>
          ) : (
            <p className="text-center text-slate-500">Bài tập chưa có câu hỏi.</p>
          )}
        </div>
      </div>
    </div>
  );
}
