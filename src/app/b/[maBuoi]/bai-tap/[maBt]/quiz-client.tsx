"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { XEM_DAP_AN_LABEL } from "@/lib/domain/labels";
import type { Option } from "@/lib/domain/types";
import { apiFetch } from "@/lib/client/api";
import { keys, readJson, removeKey, writeJson, type StoredCheckIn } from "@/lib/client/storage";
import type { ExerciseView, SubmitResult } from "@/lib/student/service";
import { type Feedback, QuestionView } from "@/components/question-view";
import { ResultView } from "./result-view";

interface Draft {
  index: number;
  answers: Record<number, Option>;
  checked: Record<number, Feedback>;
}

const EMPTY_DRAFT: Draft = { index: 0, answers: {}, checked: {} };
type Phase = "intro" | "doing" | "review" | "submitting" | "result";

const primaryBtn = "w-full rounded-2xl bg-blue-600 py-4 text-lg font-semibold text-white disabled:bg-slate-300";
const secondaryBtn = "w-full rounded-2xl border border-slate-300 bg-white py-4 text-lg disabled:opacity-40";

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : "Có lỗi xảy ra, vui lòng thử lại.";
}

function Frame({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-xl space-y-6 px-4 py-6">
      {title && <h1 className="text-xl font-bold">{title}</h1>}
      {children}
    </main>
  );
}

export default function QuizClient({ maBuoi, maBt }: { maBuoi: string; maBt: string }) {
  const [checkIn] = useState(() => readJson<StoredCheckIn>(keys.checkIn(maBuoi)));
  const draftKey = checkIn ? keys.draft(maBuoi, maBt, checkIn.ma_hs) : null;
  const [draft, setDraft] = useState<Draft>(() => (draftKey ? readJson<Draft>(draftKey) : null) ?? EMPTY_DRAFT);
  const [exercise, setExercise] = useState<ExerciseView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const load = useCallback(async () => {
    if (!checkIn) return;
    try {
      const data = await apiFetch<ExerciseView>(
        `/api/bai-tap/${encodeURIComponent(maBt)}?ma_buoi=${encodeURIComponent(maBuoi)}&ma_hs=${encodeURIComponent(checkIn.ma_hs)}`,
      );
      setExercise(data);
      setLoadError(null);
    } catch (e) {
      setLoadError(messageOf(e));
    }
  }, [checkIn, maBuoi, maBt]);

  useEffect(() => {
    if (!checkIn) return;
    let alive = true;
    (async () => {
      try {
        const data = await apiFetch<ExerciseView>(
          `/api/bai-tap/${encodeURIComponent(maBt)}?ma_buoi=${encodeURIComponent(maBuoi)}&ma_hs=${encodeURIComponent(checkIn.ma_hs)}`,
        );
        if (!alive) return;
        setExercise(data);
        setLoadError(null);
      } catch (e) {
        if (alive) setLoadError(messageOf(e));
      }
    })();
    return () => {
      alive = false;
    };
  }, [checkIn, maBuoi, maBt]);

  useEffect(() => {
    if (draftKey) writeJson(draftKey, draft);
  }, [draftKey, draft]);

  if (!checkIn) {
    return (
      <Frame>
        <p>Bạn cần điểm danh trước khi làm bài.</p>
        <Link href={`/b/${maBuoi}`} className={`${primaryBtn} block text-center`}>
          Đi tới trang điểm danh
        </Link>
      </Frame>
    );
  }

  if (loadError) {
    return (
      <Frame>
        <p role="alert" className="text-red-600">
          {loadError}
        </p>
        <button type="button" className={secondaryBtn} onClick={() => void load()}>
          Thử lại
        </button>
      </Frame>
    );
  }

  if (!exercise) {
    return (
      <Frame>
        <p className="text-center text-slate-500">Đang tải bài tập…</p>
      </Frame>
    );
  }

  const maHs = checkIn.ma_hs;
  const questions = exercise.questions;
  const total = questions.length;
  const perQuestion = exercise.xem_dap_an === "sau_moi_cau";
  const hasDraft = Object.keys(draft.answers).length > 0;

  function goTo(index: number) {
    setActionError(null);
    setDraft((d) => ({ ...d, index }));
  }

  function retry() {
    setResult(null);
    setPhase("intro");
    void load();
  }

  async function checkCurrent(thuTu: number, chon: Option) {
    setChecking(true);
    setActionError(null);
    try {
      const fb = await apiFetch<Feedback>(`/api/bai-tap/${encodeURIComponent(maBt)}/kiem-tra`, {
        ma_buoi: maBuoi,
        thu_tu: thuTu,
        chon,
      });
      setDraft((d) => ({ ...d, checked: { ...d.checked, [thuTu]: fb } }));
    } catch (e) {
      setActionError(messageOf(e));
    } finally {
      setChecking(false);
    }
  }

  async function submitAll() {
    setPhase("submitting");
    setActionError(null);
    try {
      const r = await apiFetch<SubmitResult>(`/api/bai-tap/${encodeURIComponent(maBt)}/nop`, {
        ma_buoi: maBuoi,
        ma_hs: maHs,
        tra_loi: draft.answers,
      });
      if (draftKey) removeKey(draftKey);
      setDraft(EMPTY_DRAFT);
      setResult(r);
      setPhase("result");
    } catch (e) {
      setActionError(messageOf(e));
      setPhase(perQuestion ? "doing" : "review");
    }
  }

  if (phase === "result" && result) {
    return (
      <Frame title={exercise.tieu_de}>
        <ResultView result={result} maBuoi={maBuoi} onRetry={retry} />
      </Frame>
    );
  }

  if (total === 0) {
    return (
      <Frame title={exercise.tieu_de}>
        <p className="text-slate-500">Bài tập chưa có câu hỏi.</p>
        <Link href={`/b/${maBuoi}`} className="block text-center text-slate-600 underline">
          Về trang bài học
        </Link>
      </Frame>
    );
  }

  if (phase === "intro") {
    if (exercise.con_lai === 0 && exercise.lan_gan_nhat) {
      return (
        <Frame title={exercise.tieu_de}>
          <ResultView result={{ ...exercise.lan_gan_nhat, con_lai: 0 }} maBuoi={maBuoi} onRetry={retry} />
        </Frame>
      );
    }
    return (
      <Frame title={exercise.tieu_de}>
        <div className="space-y-2 rounded-2xl bg-white p-6 shadow-sm">
          <p>
            {total} câu · {XEM_DAP_AN_LABEL[exercise.xem_dap_an]}
          </p>
          <p>{exercise.con_lai === null ? "Không giới hạn số lần làm" : `Còn ${exercise.con_lai} lượt làm`}</p>
          {exercise.lan_gan_nhat && (
            <p>
              Lần gần nhất: <strong>{exercise.lan_gan_nhat.diem}/10</strong>
            </p>
          )}
        </div>
        <button type="button" className={primaryBtn} onClick={() => setPhase("doing")}>
          {hasDraft ? "Làm tiếp" : exercise.da_lam > 0 ? "Làm lại" : "Bắt đầu làm bài"}
        </button>
        <Link href={`/b/${maBuoi}`} className="block text-center text-slate-600 underline">
          Về trang bài học
        </Link>
      </Frame>
    );
  }

  if (phase === "submitting") {
    return (
      <Frame title={exercise.tieu_de}>
        <p className="text-center text-slate-500">Đang nộp bài…</p>
      </Frame>
    );
  }

  if (phase === "review") {
    const unanswered = questions.filter((q) => !draft.answers[q.thu_tu]).length;
    return (
      <Frame title={exercise.tieu_de}>
        <h2 className="text-lg font-semibold">Xem lại bài làm</h2>
        <div className="grid grid-cols-5 gap-2">
          {questions.map((q, i) => (
            <button
              key={q.thu_tu}
              type="button"
              onClick={() => {
                goTo(i);
                setPhase("doing");
              }}
              className={`rounded-xl py-3 font-semibold ${
                draft.answers[q.thu_tu] ? "bg-blue-600 text-white" : "border-2 border-dashed border-amber-500 text-amber-700"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        {unanswered > 0 ? (
          <p className="text-amber-700">Còn {unanswered} câu chưa làm.</p>
        ) : (
          <p className="text-green-700">Bạn đã làm hết các câu.</p>
        )}
        {actionError && (
          <p role="alert" className="text-red-600">
            {actionError}
          </p>
        )}
        <button
          type="button"
          className={primaryBtn}
          onClick={() => {
            if (unanswered === 0 || window.confirm(`Còn ${unanswered} câu chưa làm. Vẫn nộp bài?`)) void submitAll();
          }}
        >
          {actionError ? "Thử nộp lại" : "Nộp bài"}
        </button>
      </Frame>
    );
  }

  const index = Math.min(draft.index, total - 1);
  const q = questions[index];
  const selected = draft.answers[q.thu_tu];
  const feedback = perQuestion ? draft.checked[q.thu_tu] : undefined;
  const isLast = index === total - 1;

  return (
    <Frame title={exercise.tieu_de}>
      <QuestionView
        question={q}
        index={index}
        total={total}
        selected={selected}
        feedback={feedback}
        onSelect={(o) => setDraft((d) => ({ ...d, answers: { ...d.answers, [q.thu_tu]: o } }))}
      />
      {actionError && (
        <p role="alert" className="text-red-600">
          {actionError}
        </p>
      )}
      {perQuestion ? (
        !feedback ? (
          <button
            type="button"
            className={primaryBtn}
            disabled={!selected || checking}
            onClick={() => {
              if (selected) void checkCurrent(q.thu_tu, selected);
            }}
          >
            {checking ? "Đang kiểm tra…" : "Kiểm tra"}
          </button>
        ) : isLast ? (
          <button type="button" className={primaryBtn} onClick={() => void submitAll()}>
            {actionError ? "Thử nộp lại" : "Nộp bài"}
          </button>
        ) : (
          <button type="button" className={primaryBtn} onClick={() => goTo(index + 1)}>
            Câu sau ▶
          </button>
        )
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={secondaryBtn} disabled={index === 0} onClick={() => goTo(index - 1)}>
            ◀ Câu trước
          </button>
          {isLast ? (
            <button type="button" className={primaryBtn} onClick={() => setPhase("review")}>
              Xem lại ▶
            </button>
          ) : (
            <button type="button" className={primaryBtn} onClick={() => goTo(index + 1)}>
              Câu sau ▶
            </button>
          )}
        </div>
      )}
    </Frame>
  );
}
