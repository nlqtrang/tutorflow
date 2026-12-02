import { QuizShell } from "./quiz-shell";

export default async function QuizPage({ params }: { params: Promise<{ maBuoi: string; maBt: string }> }) {
  const { maBuoi, maBt } = await params;
  return <QuizShell maBuoi={maBuoi} maBt={maBt} />;
}
