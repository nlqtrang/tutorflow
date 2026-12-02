import type { DiemDanh } from "./types";

/** Nguồn của dòng "bỏ tick" do giáo viên. */
export const NGUON_HUY = "giao_vien_huy" as const;

export const attendanceKey = (ma_buoi: string, ma_hs: string) => `${ma_buoi}|${ma_hs}`;

/**
 * Log `Điểm danh` chỉ thêm dòng. Trạng thái của (buổi, học sinh) = dòng MỚI NHẤT:
 * nguon = giao_vien_huy -> vắng, còn lại -> có mặt.
 * So theo thoi_gian (ISO cùng múi giờ -> so chuỗi được); trùng thời gian thì dòng nằm dưới thắng.
 * Trả về tập khoá `ma_buoi|ma_hs` đang có mặt.
 */
export function presentSet(rows: DiemDanh[]): Set<string> {
  const latest = new Map<string, { t: string; huy: boolean }>();
  for (const r of rows) {
    const key = attendanceKey(r.ma_buoi, r.ma_hs);
    const prev = latest.get(key);
    if (!prev || r.thoi_gian >= prev.t) latest.set(key, { t: r.thoi_gian, huy: r.nguon === NGUON_HUY });
  }
  const out = new Set<string>();
  for (const [key, v] of latest) if (!v.huy) out.add(key);
  return out;
}

/** Số học sinh (trong danh sách `students`, thường là học sinh hiện có của lớp) có mặt ở một buổi. */
export function countPresentIn(present: Set<string>, ma_buoi: string, students: { ma_hs: string }[]): number {
  return students.filter((h) => present.has(attendanceKey(ma_buoi, h.ma_hs))).length;
}

/** Số buổi một học sinh có mặt. */
export function countPresentFor(present: Set<string>, ma_hs: string): number {
  const suffix = `|${ma_hs}`;
  let n = 0;
  for (const k of present) if (k.endsWith(suffix)) n++;
  return n;
}

export interface GridSession {
  ma_buoi: string;
  ngay: string;
  tieu_de_bai: string;
}

export interface GridRow {
  ma_hs: string;
  ho_ten: string;
  /** Học sinh đã bị xoá khỏi lớp nhưng còn điểm danh trong tháng (chỉ xem, không tick được). */
  da_xoa: boolean;
  /** Cùng thứ tự với `sessions`. */
  cells: boolean[];
  tong: number;
}

export interface AttendanceGrid {
  sessions: GridSession[];
  rows: GridRow[];
  /** Số có mặt theo từng buổi, cùng thứ tự với `sessions`. */
  tong_theo_buoi: number[];
}

export function buildAttendanceGrid(input: {
  /** Buổi của lớp trong tháng, đã sắp theo ngày. */
  sessions: GridSession[];
  /** Học sinh hiện tại của lớp. */
  students: { ma_hs: string; ho_ten: string }[];
  /** Toàn bộ log điểm danh (hàm tự lọc). */
  log: DiemDanh[];
}): AttendanceGrid {
  const present = presentSet(input.log);
  const ids = new Set(input.sessions.map((s) => s.ma_buoi));
  const people = new Map<string, { ma_hs: string; ho_ten: string; da_xoa: boolean }>(
    input.students.map((s) => [s.ma_hs, { ma_hs: s.ma_hs, ho_ten: s.ho_ten, da_xoa: false }]),
  );
  for (const r of input.log) {
    if (ids.has(r.ma_buoi) && !people.has(r.ma_hs) && present.has(attendanceKey(r.ma_buoi, r.ma_hs))) {
      people.set(r.ma_hs, { ma_hs: r.ma_hs, ho_ten: r.ho_ten, da_xoa: true });
    }
  }
  const rows: GridRow[] = [...people.values()]
    .map((p) => {
      const cells = input.sessions.map((s) => present.has(attendanceKey(s.ma_buoi, p.ma_hs)));
      return { ...p, cells, tong: cells.filter(Boolean).length };
    })
    .sort((a, b) => Number(a.da_xoa) - Number(b.da_xoa) || a.ho_ten.localeCompare(b.ho_ten, "vi"));
  const tong_theo_buoi = input.sessions.map((_, j) => rows.filter((r) => r.cells[j]).length);
  return { sessions: input.sessions, rows, tong_theo_buoi };
}
