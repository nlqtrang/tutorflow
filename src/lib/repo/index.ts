import { AppError } from "@/lib/errors";
import { DEMO_DATA } from "./demo-data";
import { FakeRepo } from "./fake-repo";
import type { Repo } from "./repo";
import { SheetsRepo, sheetsConfigFromEnv } from "./sheets-repo";

const holder = globalThis as typeof globalThis & { __tutorflowRepo?: Repo };

/**
 * Có đủ biến GOOGLE_* -> SheetsRepo.
 * Thiếu biến khi dev -> FakeRepo với dữ liệu demo (giữ qua hot-reload).
 * Thiếu biến khi production -> lỗi 503 rõ ràng.
 */
export function getRepo(): Repo {
  if (holder.__tutorflowRepo) return holder.__tutorflowRepo;
  const cfg = sheetsConfigFromEnv();
  if (cfg) {
    holder.__tutorflowRepo = new SheetsRepo(cfg);
  } else if (process.env.NODE_ENV !== "production") {
    console.warn("[tutorflow] Chưa cấu hình Google Sheet — đang chạy với dữ liệu demo trong bộ nhớ.");
    holder.__tutorflowRepo = new FakeRepo(DEMO_DATA);
  } else {
    throw new AppError(503, "Hệ thống chưa được cài đặt xong (thiếu cấu hình Google Sheet).");
  }
  return holder.__tutorflowRepo;
}
