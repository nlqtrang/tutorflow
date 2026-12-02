"use client";

import dynamic from "next/dynamic";

const QuizClient = dynamic(() => import("./quiz-client"), {
  ssr: false,
  loading: () => <p className="p-6 text-center text-slate-500">Đang tải…</p>,
});

export function QuizShell({ maBuoi, maBt }: { maBuoi: string; maBt: string }) {
  return <QuizClient maBuoi={maBuoi} maBt={maBt} />;
}
