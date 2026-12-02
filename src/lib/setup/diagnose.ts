import { getRepo } from "@/lib/repo";
import { isRetryableGoogleError } from "@/lib/repo/retry";
import { SheetsRepo, sheetsConfigFromEnv } from "@/lib/repo/sheets-repo";

export const SHEET_ENV_VARS = ["GOOGLE_SHEET_ID", "GOOGLE_SERVICE_ACCOUNT_EMAIL", "GOOGLE_PRIVATE_KEY"] as const;

export type SetupIssue =
  | { kind: "missing_env"; missing: string[] }
  | { kind: "not_shared"; serviceEmail: string }
  | { kind: "sheet_not_found"; sheetId: string }
  | { kind: "api_disabled" }
  | { kind: "bad_key" }
  | { kind: "unknown"; detail: string };

export type SetupStatus = { ok: true; mode: "demo" | "sheets" } | { ok: false; issue: SetupIssue };

const OK_TTL_MS = 10 * 60_000;
const holder = globalThis as typeof globalThis & { __tutorflowSetup?: { at: number; status: SetupStatus } };

export function resetSetupCache(): void {
  holder.__tutorflowSetup = undefined;
}

function remember(status: SetupStatus): SetupStatus {
  holder.__tutorflowSetup = { at: Date.now(), status };
  return status;
}

function errorText(e: unknown): string {
  const err = e as { message?: unknown; response?: { data?: unknown } };
  let data = "";
  try {
    data = JSON.stringify(err?.response?.data ?? "");
  } catch {
    // bỏ qua
  }
  return `${String(err?.message ?? e)} ${data}`;
}

/** Lỗi Google -> việc giáo viên cần làm. null = lỗi tạm thời / không phải do cài đặt. */
export function classifyGoogleError(e: unknown, ctx: { serviceEmail: string; sheetId: string }): SetupIssue | null {
  if (typeof e !== "object" || e === null || isRetryableGoogleError(e)) return null;
  const err = e as { status?: unknown; code?: unknown; response?: { status?: unknown } };
  const status = Number(err.status ?? err.response?.status ?? err.code);
  const text = errorText(e);
  if (/has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(text)) return { kind: "api_disabled" };
  if (/invalid_grant|invalid_client|DECODER|PEM|private key|asn1|unsupported key/i.test(text)) return { kind: "bad_key" };
  if (status === 403) return { kind: "not_shared", serviceEmail: ctx.serviceEmail };
  if (status === 404) return { kind: "sheet_not_found", sheetId: ctx.sheetId };
  if (status === 400 || status === 401) return { kind: "unknown", detail: text.slice(0, 200) };
  return null;
}

/**
 * Kiểm tra cài đặt cho trang quản lý. Thiếu tab/dòng tiêu đề -> tự tạo (ensureSchema).
 * OK được nhớ 10 phút; lỗi không nhớ (bấm "Kiểm tra lại" là kiểm tra ngay).
 */
export async function getSetupStatus(): Promise<SetupStatus> {
  const cached = holder.__tutorflowSetup;
  if (cached && Date.now() - cached.at < OK_TTL_MS) return cached.status;

  const cfg = sheetsConfigFromEnv();
  if (!cfg) {
    if (process.env.NODE_ENV !== "production") return remember({ ok: true, mode: "demo" });
    return { ok: false, issue: { kind: "missing_env", missing: SHEET_ENV_VARS.filter((k) => !process.env[k]?.trim()) } };
  }
  const repo = getRepo();
  if (!(repo instanceof SheetsRepo)) return remember({ ok: true, mode: "demo" });
  try {
    await repo.ensureSchema();
    return remember({ ok: true, mode: "sheets" });
  } catch (e) {
    const issue = classifyGoogleError(e, { serviceEmail: cfg.clientEmail, sheetId: cfg.sheetId });
    console.error("[tutorflow] Kiểm tra Google Sheet lỗi:", e);
    // Lỗi tạm thời: để trang tự báo "hệ thống bận", không nhớ kết quả
    return issue ? { ok: false, issue } : { ok: true, mode: "sheets" };
  }
}

/** Dùng trong loadPageData/runAction: lỗi do cài đặt -> xoá cache + câu thông báo thân thiện. */
export function setupErrorMessage(e: unknown): string | null {
  const cfg = sheetsConfigFromEnv();
  if (!cfg) return null;
  if (!classifyGoogleError(e, { serviceEmail: cfg.clientEmail, sheetId: cfg.sheetId })) return null;
  resetSetupCache();
  return "Không truy cập được Google Sheet (có thể Sheet đã bị bỏ chia sẻ). Hãy tải lại trang để xem hướng dẫn khắc phục.";
}

/** Mẫu để xem thử màn hướng dẫn ở /quan-ly/cai-dat?xem-thu=<loại> (chỉ khi không phải production). */
export const SAMPLE_ISSUES: Record<SetupIssue["kind"], SetupIssue> = {
  missing_env: { kind: "missing_env", missing: [...SHEET_ENV_VARS] },
  not_shared: { kind: "not_shared", serviceEmail: "tutorflow@du-an-cua-ban.iam.gserviceaccount.com" },
  sheet_not_found: { kind: "sheet_not_found", sheetId: "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789" },
  api_disabled: { kind: "api_disabled" },
  bad_key: { kind: "bad_key" },
  unknown: { kind: "unknown", detail: "Ví dụ: thông báo lỗi gốc từ Google" },
};
