import type { KetQua } from "./types";

export interface AttemptSummary {
  so_lan: number;
  cao_nhat: KetQua | null;
  /** Lần có lan_thu lớn nhất (giống trang học sinh). */
  gan_nhat: KetQua | null;
}

export function summarizeAttempts(attempts: KetQua[]): AttemptSummary {
  let cao_nhat: KetQua | null = null;
  let gan_nhat: KetQua | null = null;
  for (const a of attempts) {
    if (!cao_nhat || a.diem > cao_nhat.diem) cao_nhat = a;
    if (!gan_nhat || a.lan_thu > gan_nhat.lan_thu || (a.lan_thu === gan_nhat.lan_thu && a.thoi_gian > gan_nhat.thoi_gian)) {
      gan_nhat = a;
    }
  }
  return { so_lan: attempts.length, cao_nhat, gan_nhat };
}

/** 6.67 -> "6,67" (kiểu Việt Nam) */
export function formatDiem(diem: number): string {
  return diem.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}
