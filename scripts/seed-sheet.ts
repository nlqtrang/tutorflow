import { DEMO_DATA } from "../src/lib/repo/demo-data";
import { SheetsRepo, sheetsConfigFromEnv } from "../src/lib/repo/sheets-repo";
import type { TabKey } from "../src/lib/repo/schema";

const CONTENT_TABS = ["lop", "hocSinh", "baiHoc", "baiTap", "cauHoi", "buoiHoc"] as const;

async function seedTab<K extends TabKey>(repo: SheetsRepo, key: K): Promise<void> {
  if ((await repo.list(key)).length > 0) {
    console.log(`- Bỏ qua "${key}": đã có dữ liệu`);
    return;
  }
  const rows = DEMO_DATA[key] ?? [];
  // 1 request cho cả tab: tránh chạm giới hạn ~60 lượt ghi/phút của service account
  await repo.appendMany(key, rows);
  console.log(`- "${key}": thêm ${rows.length} dòng`);
}

async function main(): Promise<void> {
  const cfg = sheetsConfigFromEnv();
  if (!cfg) {
    console.error("Thiếu GOOGLE_SHEET_ID / GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY trong .env.local");
    process.exit(1);
  }
  const repo = new SheetsRepo(cfg);
  const created = await repo.ensureSchema();
  console.log(created.length > 0 ? `Đã tạo tab: ${created.join(", ")}` : "Sheet đã đủ các tab.");

  if (process.argv.includes("--demo")) {
    console.log("Nạp dữ liệu demo:");
    for (const key of CONTENT_TABS) await seedTab(repo, key);
    console.log("Xong. Mở /b/demo01 để thử.");
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
