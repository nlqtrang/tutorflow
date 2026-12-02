import { teacherAuthEnabled } from "@/auth";
import { SetupScreen } from "@/components/admin/setup-screen";
import { requireTeacherPage } from "@/lib/auth/guard";
import { getSetupStatus } from "@/lib/setup/diagnose";
import { signOutAction } from "../actions";
import { AdminNav } from "./admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Đăng nhập trước (không phụ thuộc Google Sheet) — chỉ giáo viên mới thấy chi tiết cài đặt.
  // Khi TEACHER_AUTH_ENABLED tắt, requireTeacherPage luôn cho qua.
  const teacher = await requireTeacherPage();
  const setup = await getSetupStatus();
  if (!setup.ok) return <SetupScreen issue={setup.issue} />;
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <p className="font-bold">TutorFlow · Quản lý</p>
          <div className="flex items-center gap-3 text-sm">
            {teacherAuthEnabled && (
              <>
                <span className="hidden text-slate-600 sm:inline">{teacher.name}</span>
                <form action={signOutAction}>
                  <button type="submit" className="rounded-xl px-3 py-2 text-slate-700 ring-1 ring-slate-300 active:bg-slate-100">
                    Đăng xuất
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 md:flex-row md:gap-6 md:py-6">
        <aside className="md:w-56 md:shrink-0">
          <AdminNav />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
