"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Option } from "@/lib/domain/types";
import { OPTIONS } from "@/lib/domain/types";
import { btnSmall } from "@/components/admin/ui";

export interface QuestionDraft {
  /** id ổn định cho dnd/React key (không lưu) */
  key: string;
  noi_dung: string;
  A: string;
  B: string;
  C: string;
  D: string;
  dap_an: Option;
}

/** Cùng luật với server: nội dung không trống, ≥2 đáp án, đáp án đúng không trống. */
export function questionErrors(q: QuestionDraft): string[] {
  const errs: string[] = [];
  if (!q.noi_dung.trim()) errs.push("Nội dung câu hỏi đang trống.");
  if (OPTIONS.filter((k) => q[k].trim() !== "").length < 2) errs.push("Cần ít nhất 2 đáp án.");
  if (!q[q.dap_an].trim()) errs.push(`Đáp án đúng (${q.dap_an}) đang để trống.`);
  return errs;
}

export function QuestionCard({
  q,
  index,
  total,
  errors,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
}: {
  q: QuestionDraft;
  index: number;
  total: number;
  errors: string[];
  onChange: (patch: Partial<QuestionDraft>) => void;
  onMove: (delta: -1 | 1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: q.key,
  });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const hasError = errors.length > 0;

  return (
    <li
      id={`q-${q.key}`}
      ref={setNodeRef}
      style={style}
      className={`space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ${
        hasError ? "ring-2 ring-red-500" : "ring-slate-200"
      } ${isDragging ? "relative z-10 shadow-lg" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Kéo để đổi thứ tự câu ${index + 1}`}
          className="cursor-grab touch-none rounded-lg px-2 py-1 text-xl leading-none text-slate-400 hover:bg-slate-100 active:cursor-grabbing"
        >
          ⋮⋮
        </button>
        <span className="font-semibold">Câu {index + 1}</span>
        <div className="ml-auto flex flex-wrap gap-1">
          <button
            type="button"
            aria-label="Chuyển lên"
            className={btnSmall}
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label="Chuyển xuống"
            className={btnSmall}
            disabled={index === total - 1}
            onClick={() => onMove(1)}
          >
            ↓
          </button>
          <button type="button" className={btnSmall} onClick={onDuplicate}>
            Nhân bản
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="rounded-xl px-3 py-2 text-sm font-medium text-red-700 ring-1 ring-red-200 active:bg-red-50"
          >
            Xoá câu
          </button>
        </div>
      </div>

      <textarea
        aria-label={`Nội dung câu ${index + 1}`}
        rows={2}
        value={q.noi_dung}
        onChange={(e) => onChange({ noi_dung: e.target.value })}
        placeholder="Nội dung câu hỏi"
        className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
      />

      <div className="space-y-2">
        {OPTIONS.map((k) => {
          const correct = q.dap_an === k;
          return (
            <div key={k} className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={correct}
                aria-label={`Đánh dấu ${k} là đáp án đúng`}
                title="Bấm để đánh dấu đáp án đúng"
                onClick={() => onChange({ dap_an: k })}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-bold ${
                  correct ? "border-green-600 bg-green-600 text-white" : "border-slate-300 bg-white text-slate-500"
                }`}
              >
                {correct ? "✓" : k}
              </button>
              <input
                aria-label={`Đáp án ${k} câu ${index + 1}`}
                value={q[k]}
                onChange={(e) => onChange({ [k]: e.target.value })}
                placeholder={k === "C" || k === "D" ? `${k} (không bắt buộc)` : `Đáp án ${k}`}
                className={`w-full min-w-0 rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-blue-100 ${
                  correct ? "border-green-500 bg-green-50" : "border-slate-300"
                }`}
              />
            </div>
          );
        })}
      </div>

      {hasError && (
        <ul className="list-inside list-disc text-sm text-red-600">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </li>
  );
}
