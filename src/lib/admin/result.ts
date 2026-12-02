import { ZodError } from "zod";
import { AppError } from "@/lib/errors";
import { setupErrorMessage } from "@/lib/setup/diagnose";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

/** Server action không ném lỗi ra client (Next che thông điệp ở production) — trả về { ok, error }. */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
    const setupMsg = setupErrorMessage(e);
    if (setupMsg) return { ok: false, error: setupMsg };
    console.error(e);
    return { ok: false, error: "Hệ thống đang bận, vui lòng thử lại sau ít phút." };
  }
}
