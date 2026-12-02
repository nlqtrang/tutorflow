"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { deleteExerciseAction, saveExerciseAction } from "@/app/quan-ly/actions";
import { StudentPreview } from "@/components/admin/student-preview";
import { btnDanger, btnPrimary, btnSecondary, cardClass, inputClass, Notice } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import type { ExerciseEditorData } from "@/lib/admin/service";
import type { XemDapAn } from "@/lib/domain/types";
import { QuestionCard, type QuestionDraft, questionErrors } from "./question-card";

const MODES: { value: XemDapAn; label: string; hint: string }[] = [
  { value: "khong", label: "Không cho xem", hint: "Học sinh chỉ thấy điểm, không thấy đáp án đúng." },
  { value: "sau_moi_cau", label: "Xem sau mỗi câu", hint: "Chọn xong bấm Kiểm tra là biết đúng/sai ngay." },
  { value: "sau_khi_nop", label: "Xem sau khi nộp", hint: "Nộp bài xong mới xem lại từng câu và đáp án." },
];

let seq = 0;
const nextKey = () => `n${++seq}`;

const blankQuestion = (): QuestionDraft => ({ key: nextKey(), noi_dung: "", A: "", B: "", C: "", D: "", dap_an: "A" });

/** Dữ liệu gửi lên server (bỏ key) — dùng cả để so sánh "Chưa lưu". */
function toPayload(tieu_de: string, xem_dap_an: XemDapAn, so_lan_toi_da: number, questions: QuestionDraft[]) {
  return {
    tieu_de,
    xem_dap_an,
    so_lan_toi_da,
    questions: questions.map((q) => ({ noi_dung: q.noi_dung, A: q.A, B: q.B, C: q.C, D: q.D, dap_an: q.dap_an })),
  };
}

export function ExerciseEditor({ baiTap, baiHoc, cauHoi, so_bai_nop }: ExerciseEditorData) {
  const router = useRouter();
  const save = useAdminAction();
  const remove = useAdminAction();

  const [title, setTitle] = useState(baiTap.tieu_de);
  const [mode, setMode] = useState<XemDapAn>(baiTap.xem_dap_an);
  const [unlimited, setUnlimited] = useState(baiTap.so_lan_toi_da === 0);
  const [soLan, setSoLan] = useState(String(baiTap.so_lan_toi_da || 1));
  const [questions, setQuestions] = useState<QuestionDraft[]>(() =>
    cauHoi.map((q, i) => ({ key: `c${i}`, noi_dung: q.noi_dung, A: q.A, B: q.B, C: q.C, D: q.D, dap_an: q.dap_an })),
  );
  const [saved, setSaved] = useState(() =>
    JSON.stringify(toPayload(baiTap.tieu_de, baiTap.xem_dap_an, baiTap.so_lan_toi_da, questions)),
  );
  const [savedOnce, setSavedOnce] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);

  const soLanNum = Number(soLan);
  const soLanValid = Number.isInteger(soLanNum) && soLanNum >= 1 && soLanNum <= 100;
  const so_lan_toi_da = unlimited ? 0 : soLanValid ? soLanNum : -1;
  const payload = toPayload(title, mode, so_lan_toi_da, questions);
  const dirty = JSON.stringify(payload) !== saved;
  const errorsByKey = new Map(questions.map((q) => [q.key, showErrors ? questionErrors(q) : []]));

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function update(key: string, patch: Partial<QuestionDraft>) {
    setQuestions((qs) => qs.map((q) => (q.key === key ? { ...q, ...patch } : q)));
  }

  function move(index: number, delta: -1 | 1) {
    setQuestions((qs) => {
      const to = index + delta;
      return to < 0 || to >= qs.length ? qs : arrayMove(qs, index, to);
    });
  }

  function duplicate(index: number) {
    const key = nextKey();
    setQuestions((qs) => [...qs.slice(0, index + 1), { ...qs[index], key }, ...qs.slice(index + 1)]);
  }

  function removeQuestion(index: number) {
    const q = questions[index];
    const hasContent = [q.noi_dung, q.A, q.B, q.C, q.D].some((s) => s.trim() !== "");
    if (hasContent && !window.confirm(`Xoá câu ${index + 1}?`)) return;
    setQuestions((qs) => qs.filter((x) => x.key !== q.key));
  }

  function addQuestion() {
    const q = blankQuestion();
    setQuestions((qs) => [...qs, q]);
    setTimeout(() => {
      const el = document.getElementById(`q-${q.key}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.querySelector("textarea")?.focus({ preventScroll: true });
    }, 50);
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setQuestions((qs) => {
      const from = qs.findIndex((q) => q.key === active.id);
      const to = qs.findIndex((q) => q.key === over.id);
      return from < 0 || to < 0 ? qs : arrayMove(qs, from, to);
    });
  }

  function onSave() {
    setLocalError(null);
    if (!title.trim()) return setLocalError("Tên bài tập không được để trống.");
    if (!unlimited && !soLanValid) return setLocalError("Số lần làm phải từ 1 đến 100.");
    const bad = questions.filter((q) => questionErrors(q).length > 0).length;
    if (bad > 0) {
      setShowErrors(true);
      return setLocalError(`Có ${bad} câu cần sửa (đánh dấu đỏ).`);
    }
    setShowErrors(false);
    const snapshot = JSON.stringify(payload);
    save.run(() => saveExerciseAction({ ma_bt: baiTap.ma_bt, ...payload }), {
      refresh: false,
      onSuccess: () => {
        setSaved(snapshot);
        setSavedOnce(true);
      },
    });
  }

  function onDelete() {
    if (!window.confirm(`Xoá bài tập "${baiTap.tieu_de}" cùng toàn bộ câu hỏi? Kết quả học sinh đã nộp vẫn được giữ.`)) {
      return;
    }
    remove.run(() => deleteExerciseAction(baiTap.ma_bt), {
      refresh: false,
      onSuccess: (ma_bai) => router.push(`/quan-ly/bai-hoc/${ma_bai}`),
    });
  }

  const closePreview = useCallback(() => setPreviewing(false), []);
  const error = localError ?? save.error;

  return (
    <div className="space-y-4 pb-4">
      <div className="space-y-2">
        <Link href={`/quan-ly/bai-hoc/${baiHoc.ma_bai}`} className="inline-block text-sm text-blue-700 underline">
          ← {baiHoc.tieu_de}
        </Link>
        <h1 className="break-words text-2xl font-bold">{title.trim() || "(chưa có tên)"}</h1>
      </div>

      {so_bai_nop > 0 && (
        <p className="rounded-2xl bg-amber-50 p-4 text-amber-800 ring-1 ring-amber-200">
          Đã có {so_bai_nop} lượt nộp. Sửa câu hỏi sẽ không chấm lại điểm cũ.
        </p>
      )}

      {/* Cài đặt */}
      <section className={`${cardClass} space-y-4`}>
        <h2 className="text-lg font-semibold">Cài đặt</h2>
        <div className="space-y-2">
          <label htmlFor="ex-title" className="block text-sm font-medium text-slate-700">
            Tên bài tập
          </label>
          <input
            id="ex-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-slate-700">Xem đáp án</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {MODES.map((m) => (
              <label
                key={m.value}
                className={`block cursor-pointer rounded-2xl border-2 p-3 ${
                  mode === m.value ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="xem_dap_an"
                  value={m.value}
                  checked={mode === m.value}
                  onChange={() => setMode(m.value)}
                  className="sr-only"
                />
                <span className="block font-semibold">{m.label}</span>
                <span className="block text-sm text-slate-600">{m.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-2">
          <label htmlFor="ex-attempts" className="block text-sm font-medium text-slate-700">
            Số lần làm
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <input
              id="ex-attempts"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={unlimited ? "" : soLan}
              disabled={unlimited}
              onChange={(e) => setSoLan(e.target.value)}
              className={`${inputClass} w-28 disabled:bg-slate-100`}
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={unlimited}
                onChange={(e) => setUnlimited(e.target.checked)}
                className="h-5 w-5"
              />
              Không giới hạn
            </label>
          </div>
        </div>
      </section>

      {/* Câu hỏi */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Câu hỏi ({questions.length})</h2>
          <button type="button" className={btnSecondary} onClick={() => setPreviewing(true)}>
            Xem trước như học sinh
          </button>
        </div>
        {questions.length === 0 && <p className="text-slate-500">Chưa có câu hỏi. Bấm “+ Thêm câu hỏi”.</p>}
        <DndContext id="question-dnd" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={questions.map((q) => q.key)} strategy={verticalListSortingStrategy}>
            <ol className="space-y-3">
              {questions.map((q, i) => (
                <QuestionCard
                  key={q.key}
                  q={q}
                  index={i}
                  total={questions.length}
                  errors={errorsByKey.get(q.key) ?? []}
                  onChange={(patch) => update(q.key, patch)}
                  onMove={(d) => move(i, d)}
                  onDuplicate={() => duplicate(i)}
                  onRemove={() => removeQuestion(i)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
        <button
          type="button"
          onClick={addQuestion}
          className="w-full rounded-2xl border-2 border-dashed border-slate-300 py-4 font-semibold text-blue-700 active:bg-slate-100"
        >
          + Thêm câu hỏi
        </button>
      </section>

      {/* Thanh lưu dính đáy */}
      <div className="sticky bottom-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 p-3 shadow-lg ring-1 ring-slate-200 backdrop-blur">
        <div className="min-w-0 flex-1 text-sm">
          {save.pending ? (
            <span className="text-slate-600">Đang lưu…</span>
          ) : error ? (
            <span role="alert" className="text-red-700">
              {error}
            </span>
          ) : dirty ? (
            <span className="font-medium text-amber-700">Chưa lưu</span>
          ) : savedOnce ? (
            <span className="font-medium text-green-700">Đã lưu ✓</span>
          ) : (
            <span className="text-slate-500">Không có thay đổi</span>
          )}
        </div>
        <button type="button" className={btnPrimary} disabled={save.pending || !dirty} onClick={onSave}>
          {save.pending ? "Đang lưu…" : "Lưu"}
        </button>
      </div>

      <div className="border-t border-slate-200 pt-4">
        <button type="button" className={btnDanger} disabled={remove.pending} onClick={onDelete}>
          {remove.pending ? "Đang xoá…" : "Xoá bài tập"}
        </button>
        <div className="mt-2">
          <Notice error={remove.error} />
        </div>
      </div>

      {previewing && <StudentPreview title={title} questions={questions} onClose={closePreview} />}
    </div>
  );
}
