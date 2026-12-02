"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { btnPrimary } from "./ui";

/** Nút "Kiểm tra lại": làm mới trang để chạy lại kiểm tra cài đặt. */
export function ReloadButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={`${btnPrimary} w-full sm:w-auto`}
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? "Đang kiểm tra…" : "Kiểm tra lại"}
    </button>
  );
}
