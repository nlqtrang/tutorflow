"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { ActionResult } from "@/lib/admin/result";

interface RunOptions<T> {
  /** Thông báo xanh khi thành công (tự ẩn sau ~3s). */
  success?: string | ((data: T) => string);
  onSuccess?: (data: T) => void;
  /** Mặc định true: router.refresh() sau khi thành công. */
  refresh?: boolean;
}

/** Gọi server action với trạng thái đang lưu, lỗi đỏ và thông báo xanh tự ẩn. */
export function useAdminAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(null), 3000);
    return () => clearTimeout(t);
  }, [success]);

  function run<T>(action: () => Promise<ActionResult<T>>, opts: RunOptions<T> = {}) {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      let res: ActionResult<T>;
      try {
        res = await action();
      } catch {
        res = { ok: false, error: "Không kết nối được máy chủ, vui lòng thử lại." };
      }
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const data = res.data;
      if (opts.success) setSuccess(typeof opts.success === "function" ? opts.success(data) : opts.success);
      opts.onSuccess?.(data);
      if (opts.refresh !== false) router.refresh();
    });
  }

  return { pending, error, success, run, setError };
}
