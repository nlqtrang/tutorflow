import { redirect } from "next/navigation";
import { devLoginEnabled } from "@/auth";
import { getTeacher } from "@/lib/auth/guard";
import { devSignInAction, googleSignInAction } from "../actions";

const buttonClass =
  "w-full rounded-2xl bg-blue-600 px-5 py-4 text-lg font-semibold text-white active:bg-blue-700";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getTeacher()) redirect("/quan-ly");
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold">TutorFlow · Quản lý</h1>
        <p className="text-slate-600">Đăng nhập để soạn bài, quản lý lớp và tạo link buổi học.</p>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            Email này không có quyền quản lý. Hãy liên hệ người cài đặt để thêm email vào TEACHER_EMAILS.
          </p>
        )}

        {devLoginEnabled ? (
          <form action={devSignInAction} className="flex flex-col gap-2">
            <button type="submit" className={buttonClass}>
              Đăng nhập dev (chỉ local)
            </button>
            <p className="text-center text-sm text-slate-500">
              Chưa cấu hình Google OAuth — đăng nhập với tài khoản giaovien@demo.local
            </p>
          </form>
        ) : (
          <form action={googleSignInAction}>
            <button type="submit" className={buttonClass}>
              Đăng nhập bằng Google
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
