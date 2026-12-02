/**
 * Kiểm tra kết nối Google Sheet trước khi deploy.
 *   npm run check-sheet              -> kiểm tra cấu hình, quyền, locale, các tab
 *   npm run check-sheet -- --burst 40 -> thêm: bắn 40 lượt đọc song song để xem có bị giới hạn (429) không
 */
import { auth, sheets } from "@googleapis/sheets";
import { sheetsConfigFromEnv } from "../src/lib/repo/sheets-repo";
import { TAB_KEYS, TABS } from "../src/lib/repo/schema";

function explain(e: unknown): string {
  const err = e as { message?: string; status?: number; code?: number | string; response?: { status?: number } };
  const msg = String(err.message ?? e);
  const status = Number(err.status ?? err.response?.status ?? err.code);
  if (/DECODER|PEM|asn1|private key|invalid_grant.*JWT|error:1E08010C/i.test(msg)) {
    return "GOOGLE_PRIVATE_KEY sai định dạng. Dán nguyên giá trị private_key trong file JSON (bắt đầu bằng -----BEGIN PRIVATE KEY-----).";
  }
  if (/invalid_grant|invalid_client|account not found/i.test(msg)) {
    return "Service account không hợp lệ: kiểm tra GOOGLE_SERVICE_ACCOUNT_EMAIL khớp client_email và key chưa bị xoá.";
  }
  if (status === 403 && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) {
    return "Google Sheets API chưa được bật cho project. Vào APIs & Services → Library → bật Google Sheets API (đợi 1–2 phút).";
  }
  if (status === 403) return "Sheet chưa được share cho email service account với quyền Editor.";
  if (status === 404) return "Không tìm thấy Sheet: kiểm tra GOOGLE_SHEET_ID (đoạn giữa /d/ và /edit trong link).";
  if (status === 429) return "Đã chạm giới hạn lượt gọi Google (429).";
  return msg;
}

async function main(): Promise<void> {
  const cfg = sheetsConfigFromEnv();
  if (!cfg) {
    console.error("✗ Thiếu GOOGLE_SHEET_ID / GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY trong .env.local");
    process.exit(1);
  }
  if (!cfg.privateKey.startsWith("-----BEGIN PRIVATE KEY-----") || !cfg.privateKey.includes("\n")) {
    console.error("✗ GOOGLE_PRIVATE_KEY không giống private key (thiếu dòng BEGIN hoặc thiếu \\n).");
    process.exit(1);
  }
  console.log(`✓ Đọc được cấu hình (service account: ${cfg.clientEmail})`);

  const client = new auth.GoogleAuth({
    credentials: { client_email: cfg.clientEmail, private_key: cfg.privateKey },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const api = sheets({ version: "v4", auth: client });

  const meta = await api.spreadsheets.get({
    spreadsheetId: cfg.sheetId,
    fields: "properties(title,locale,timeZone),sheets.properties.title",
  });
  const p = meta.data.properties;
  console.log(`✓ Mở được Sheet "${p?.title}" (locale ${p?.locale}, múi giờ ${p?.timeZone})`);
  if (p?.locale && !p.locale.startsWith("en")) {
    console.log(`  · Locale ${p.locale}: số thập phân có thể hiển thị dạng 7,5 — app đã tự đổi về 7.5 khi đọc.`);
  }

  const titles = new Set((meta.data.sheets ?? []).map((s) => s.properties?.title ?? ""));
  const missing = TAB_KEYS.filter((k) => !titles.has(TABS[k].name)).map((k) => TABS[k].name);
  console.log(missing.length === 0 ? "✓ Đủ 8 tab" : `! Thiếu tab: ${missing.join(", ")} → chạy: npm run seed`);

  // Thử ghi: quyền Viewer vẫn đọc được nhưng sẽ hỏng khi học sinh điểm danh
  await api.spreadsheets.values.get({ spreadsheetId: cfg.sheetId, range: "A1" });
  const probe = await api.spreadsheets.batchUpdate({
    spreadsheetId: cfg.sheetId,
    requestBody: { requests: [{ addSheet: { properties: { title: `_check_${Date.now()}` } } }] },
  });
  const probeId = probe.data.replies?.[0]?.addSheet?.properties?.sheetId;
  if (probeId != null) {
    await api.spreadsheets.batchUpdate({
      spreadsheetId: cfg.sheetId,
      requestBody: { requests: [{ deleteSheet: { sheetId: probeId } }] },
    });
  }
  console.log("✓ Có quyền ghi (Editor)");

  const i = process.argv.indexOf("--burst");
  if (i > 0) {
    const n = Number(process.argv[i + 1] ?? 40) || 40;
    const range = missing.length === 0 ? `'${TABS.hocSinh.name}'` : "A1";
    const t0 = Date.now();
    const results = await Promise.allSettled(
      Array.from({ length: n }, () => api.spreadsheets.values.get({ spreadsheetId: cfg.sheetId, range })),
    );
    const failed = results.filter((r) => r.status === "rejected");
    const limited = failed.filter((r) => Number((r.reason as { status?: number }).status) === 429).length;
    console.log(
      `${failed.length === 0 ? "✓" : "!"} ${n} lượt đọc song song trong ${Date.now() - t0}ms: ` +
        `${n - failed.length} OK, ${limited} bị giới hạn (429), ${failed.length - limited} lỗi khác`,
    );
    if (limited > 0) {
      console.log("  · App có cache + tự thử lại khi gặp 429, nhưng nên xin tăng quota nếu lớp đông.");
    }
  }
  console.log("Xong — kết nối Google Sheet hoạt động.");
}

main().catch((e: unknown) => {
  console.error(`✗ ${explain(e)}`);
  process.exit(1);
});
