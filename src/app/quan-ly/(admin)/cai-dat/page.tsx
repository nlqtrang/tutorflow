import Link from "next/link";
import { SetupGuide } from "@/components/admin/setup-guide";
import { cardClass, PageHeader } from "@/components/admin/ui";
import { requireTeacherPage } from "@/lib/auth/guard";
import { getSetupStatus, SAMPLE_ISSUES, type SetupIssue } from "@/lib/setup/diagnose";

const PREVIEWS: { kind: SetupIssue["kind"]; label: string }[] = [
  { kind: "missing_env", label: "Thiếu biến môi trường" },
  { kind: "not_shared", label: "Chưa chia sẻ Sheet" },
  { kind: "sheet_not_found", label: "Sai ID Sheet" },
  { kind: "api_disabled", label: "Chưa bật API" },
  { kind: "bad_key", label: "Sai khoá" },
  { kind: "unknown", label: "Lỗi khác" },
];

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ "xem-thu"?: string }> }) {
  await requireTeacherPage();
  const sp = await searchParams;
  const status = await getSetupStatus();
  const isDev = process.env.NODE_ENV !== "production";
  const wanted = sp["xem-thu"];
  const previewKind =
    isDev && wanted && Object.prototype.hasOwnProperty.call(SAMPLE_ISSUES, wanted)
      ? (wanted as SetupIssue["kind"])
      : null;

  return (
    <div className="space-y-4">
      <PageHeader title="Cài đặt" />
      <section className={`${cardClass} space-y-2`}>
        <h2 className="text-lg font-bold">Kết nối dữ liệu</h2>
        {status.ok && status.mode === "demo" ? (
          <p>
            Đang chạy <b>dữ liệu demo</b> trong bộ nhớ (chưa nối Google Sheet). Dữ liệu mất khi tắt máy chủ.
          </p>
        ) : (
          <p>✅ Đã kết nối Google Sheet.</p>
        )}
      </section>
      {isDev && (
        <section className={`${cardClass} space-y-3`}>
          <h2 className="text-lg font-bold">Xem thử màn hướng dẫn cài đặt</h2>
          <div className="flex flex-wrap gap-2">
            {PREVIEWS.map((p) => (
              <Link
                key={p.kind}
                href={`/quan-ly/cai-dat?xem-thu=${p.kind}`}
                className="rounded-xl bg-white px-3 py-2 text-sm font-medium text-blue-700 ring-1 ring-slate-300 active:bg-slate-100"
              >
                {p.label}
              </Link>
            ))}
          </div>
        </section>
      )}
      {previewKind && (
        <section className="space-y-3 rounded-2xl bg-white p-4 ring-2 ring-amber-300">
          <p className="text-sm font-semibold text-amber-700">Đây là bản xem thử</p>
          <SetupGuide issue={SAMPLE_ISSUES[previewKind]} />
        </section>
      )}
    </div>
  );
}
