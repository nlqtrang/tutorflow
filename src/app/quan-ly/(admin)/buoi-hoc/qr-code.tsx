"use client";

import { toDataURL } from "qrcode";
import { useEffect, useState } from "react";

/** Mã QR dạng ảnh, tạo ở client. */
export function QrCode({ value, width = 320, className = "" }: { value: string; width?: number; className?: string }) {
  const [qr, setQr] = useState<{ value: string; src: string } | null>(null);

  useEffect(() => {
    let alive = true;
    toDataURL(value, { width, margin: 1 })
      .then((src) => {
        if (alive) setQr({ value, src });
      })
      .catch(() => {
        /* giữ khung trống */
      });
    return () => {
      alive = false;
    };
  }, [value, width]);

  if (!qr || qr.value !== value) {
    return <div aria-hidden className={`aspect-square animate-pulse rounded-xl bg-slate-100 ${className}`} />;
  }
  // eslint-disable-next-line @next/next/no-img-element -- ảnh data URL tạo tại chỗ
  return <img src={qr.src} alt={`Mã QR: ${value}`} className={`aspect-square ${className}`} />;
}

/** Chiếu QR toàn màn hình: nền trắng, QR thật to + link chữ to; bấm (hoặc Esc) để đóng. */
export function QrOverlay({ url, caption, onClose }: { url: string; caption?: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mã QR buổi học"
      onClick={onClose}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center gap-4 overflow-auto bg-white p-6 text-black"
    >
      {caption && <p className="text-center text-xl font-semibold sm:text-3xl">{caption}</p>}
      <QrCode value={url} width={800} className="w-[min(85vw,65vh)]" />
      <p className="break-all text-center font-mono text-2xl font-bold sm:text-4xl">{url.replace(/^https?:\/\//, "")}</p>
      <p className="text-sm text-slate-500">Bấm vào bất kỳ đâu để đóng</p>
    </div>
  );
}
