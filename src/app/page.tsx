import Link from "next/link";

export default function Home() {
  const demo = process.env.NODE_ENV !== "production" && !process.env.GOOGLE_SHEET_ID;
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">TutorFlow</h1>
      <p className="text-slate-600">Mở link buổi học thầy cô gửi để điểm danh và làm bài tập.</p>
      {demo && (
        <Link href="/b/demo01" className="text-blue-700 underline">
          Mở buổi học demo
        </Link>
      )}
      <Link href="/quan-ly" className="mt-6 text-sm text-slate-500 underline">
        Dành cho giáo viên →
      </Link>
    </main>
  );
}
