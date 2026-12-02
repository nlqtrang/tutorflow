const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/** ISO 8601 theo giờ Việt Nam, vd. 2026-12-07T19:02:03.000+07:00 */
export function toVnIso(date: Date): string {
  return new Date(date.getTime() + VN_OFFSET_MS).toISOString().replace("Z", "+07:00");
}

/** YYYY-MM-DD theo giờ Việt Nam */
export function toVnDate(date: Date): string {
  return toVnIso(date).slice(0, 10);
}

/** YYYY-MM-DD -> DD/MM/YYYY; chuỗi khác giữ nguyên */
export function formatVnDate(ngay: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ngay);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ngay;
}

/** "YYYY-MM" theo giờ Việt Nam */
export function toVnMonth(date: Date): string {
  return toVnDate(date).slice(0, 7);
}

export function isMonth(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

/** Tham số tháng từ URL; sai/thiếu -> tháng hiện tại (giờ VN). */
export function normalizeMonth(s: string | null | undefined, now: Date): string {
  return s && isMonth(s) ? s : toVnMonth(now);
}

/** "2026-12" + 1 -> "2027-01" */
export function shiftMonth(thang: string, delta: number): string {
  const [y, m] = thang.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

/** "2026-12" -> "Tháng 12/2026" */
export function formatVnMonth(thang: string): string {
  const [y, m] = thang.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

/** ISO giờ VN -> "DD/MM/YYYY HH:mm"; chuỗi lạ giữ nguyên */
export function formatVnDateTime(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : iso;
}

/** ISO giờ VN -> "YYYY-MM-DD HH:mm" (Excel hiểu đúng, không nhầm ngày/tháng) */
export function formatCsvDateTime(iso: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso);
  return m ? `${m[1]} ${m[2]}` : iso;
}
