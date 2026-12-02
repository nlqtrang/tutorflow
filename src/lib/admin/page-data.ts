import { notFound } from "next/navigation";
import { AppError } from "@/lib/errors";
import { getRepo } from "@/lib/repo";
import type { Repo } from "@/lib/repo/repo";
import { setupErrorMessage } from "@/lib/setup/diagnose";

export type PageData<T> = { ok: true; data: T } | { ok: false; message: string };

/** Tải dữ liệu cho trang quản lý: 404 -> notFound(), lỗi khác -> thông báo hiển thị được. */
export async function loadPageData<T>(fn: (repo: Repo) => Promise<T>): Promise<PageData<T>> {
  try {
    return { ok: true, data: await fn(getRepo()) };
  } catch (e) {
    if (e instanceof AppError && e.status === 404) notFound();
    if (e instanceof AppError) return { ok: false, message: e.message };
    const setupMsg = setupErrorMessage(e);
    if (setupMsg) return { ok: false, message: setupMsg };
    console.error(e);
    return { ok: false, message: "Hệ thống đang bận, vui lòng tải lại trang sau ít phút." };
  }
}
