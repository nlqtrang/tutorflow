"use client";

import { CopyButton } from "./copy-button";

/** CopyButton cho chuỗi cố định (server component không truyền được hàm getText). */
export function CopyText({ text, label }: { text: string; label?: string }) {
  return <CopyButton getText={() => text} label={label} />;
}
