"use client";

import { useState } from "react";
import { btnSmall } from "./ui";

/** Nút copy; getText gọi lúc bấm (để dùng window.location.origin an toàn). */
export function CopyButton({
  getText,
  label = "Copy link",
  className = btnSmall,
}: {
  getText: () => string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = getText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Trình duyệt chặn clipboard (vd. không phải https) -> cho người dùng tự copy
      window.prompt("Copy link này:", text);
    }
  }

  return (
    <button type="button" onClick={() => void copy()} className={className}>
      {copied ? "Đã copy ✓" : label}
    </button>
  );
}
