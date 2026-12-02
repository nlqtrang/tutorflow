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
