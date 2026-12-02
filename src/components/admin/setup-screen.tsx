import { signOutAction } from "@/app/quan-ly/actions";
import { teacherAuthEnabled } from "@/auth";
import type { SetupIssue } from "@/lib/setup/diagnose";
import { ReloadButton } from "./reload-button";
import { SetupGuide } from "./setup-guide";

/** Màn hình toàn trang hiện khi Google Sheet chưa sẵn sàng (khi bật đăng nhập thì chỉ giáo viên đã đăng nhập mới thấy). */
export function SetupScreen({ issue }: { issue: SetupIssue }) {
  return (
    <div className="min-h-dvh bg-slate-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-2xl space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-sm font-semibold text-slate-500">TutorFlow · Cài đặt</h1>
          {teacherAuthEnabled && (
            <form action={signOutAction}>
              <button
                type="submit"
                className="rounded-xl px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-300 active:bg-slate-100"
              >
                Đăng xuất
              </button>
            </form>
          )}
        </div>
        <SetupGuide issue={issue} />
        <ReloadButton />
      </div>
    </div>
  );
}
