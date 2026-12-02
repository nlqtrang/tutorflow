import type { SetupIssue } from "@/lib/setup/diagnose";
import { ReloadButton } from "./reload-button";
import { SetupGuide } from "./setup-guide";

/** Màn hình toàn trang hiện khi Google Sheet chưa sẵn sàng. */
export function SetupScreen({ issue }: { issue: SetupIssue }) {
  return (
    <div className="min-h-dvh bg-slate-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-2xl space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <p className="text-sm font-semibold text-slate-500">TutorFlow · Cài đặt</p>
        <SetupGuide issue={issue} />
        <ReloadButton />
      </div>
    </div>
  );
}
