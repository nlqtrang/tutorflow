"use client";

import type { PublicQuestion } from "@/lib/domain/reveal";
import type { Option } from "@/lib/domain/types";

export interface Feedback {
  dung: boolean;
  dap_an: Option;
}

function optionClass(key: Option, selected: Option | undefined, feedback: Feedback | undefined): string {
  if (feedback) {
    if (key === feedback.dap_an) return "border-green-600 bg-green-50";
    if (key === selected) return "border-red-600 bg-red-50";
    return "border-slate-200 bg-white opacity-60";
  }
  return key === selected ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white";
}

export function QuestionView({
  question,
  index,
  total,
  selected,
  feedback,
  onSelect,
}: {
  question: PublicQuestion;
  index: number;
  total: number;
  selected: Option | undefined;
  feedback: Feedback | undefined;
  onSelect: (o: Option) => void;
}) {
  return (
    <section className="space-y-4">
      <div>
        <p className="text-sm text-slate-500">
          Câu {index + 1}/{total}
        </p>
        <div className="mt-1 h-2 rounded-full bg-slate-200">
          <div className="h-2 rounded-full bg-blue-600 transition-all" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      </div>
      <h2 className="whitespace-pre-line text-lg font-semibold">{question.noi_dung}</h2>
      <div className="space-y-3">
        {question.options.map((o) => (
          <button
            key={o.key}
            type="button"
            disabled={Boolean(feedback)}
            onClick={() => onSelect(o.key)}
            className={`w-full rounded-2xl border-2 px-4 py-4 text-left text-base ${optionClass(o.key, selected, feedback)}`}
          >
            <span className="mr-2 font-bold">{o.key}.</span>
            {o.text}
          </button>
        ))}
      </div>
      {feedback && (
        <p role="status" className={`font-semibold ${feedback.dung ? "text-green-700" : "text-red-700"}`}>
          {feedback.dung ? "✅ Chính xác!" : `❌ Chưa đúng. Đáp án đúng là ${feedback.dap_an}.`}
        </p>
      )}
    </section>
  );
}
