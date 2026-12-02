import {
  type AttendanceGrid,
  buildAttendanceGrid,
  countPresentIn,
  type GridSession,
  NGUON_HUY,
  presentSet,
} from "@/lib/domain/attendance";
import type { CsvCell } from "@/lib/domain/csv";
import { summarizeAttempts } from "@/lib/domain/results";
import { formatCsvDateTime, toVnIso } from "@/lib/domain/time";
import type { CauHoi, ChiTietCau, Lop } from "@/lib/domain/types";
import { AppError } from "@/lib/errors";
import type { Repo } from "@/lib/repo/repo";

const byVi = (a: string, b: string) => a.localeCompare(b, "vi");
const sortClasses = (lops: Lop[]) => [...lops].sort((a, b) => byVi(a.ten_lop, b.ten_lop));

// ---------- Tổng quan ----------

export interface OverviewSession {
  ma_buoi: string;
  ngay: string;
  ma_lop: string;
  ten_lop: string;
  tieu_de_bai: string;
  si_so: number;
  so_co_mat: number;
  so_bai_tap: number;
  /** Số học sinh đã nộp ít nhất 1 bài trong buổi này. */
  so_da_nop: number;
}

export interface Overview {
  hom_nay: OverviewSession[];
  sap_toi: OverviewSession[];
  gan_day: OverviewSession[];
  co_lop: boolean;
}

export async function getOverview(repo: Repo, today: string): Promise<Overview> {
  const [buoi, lops, bai, bt, hs, dd, kq] = await Promise.all([
    repo.list("buoiHoc"),
    repo.list("lop"),
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
    repo.list("ketQua"),
  ]);
  const present = presentSet(dd);
  // Chỉ đếm học sinh hiện có của lớp -> không bao giờ vượt sĩ số
  const rows: OverviewSession[] = buoi.map((b) => {
    const students = hs.filter((h) => h.ma_lop === b.ma_lop);
    const submitted = new Set(kq.filter((k) => k.ma_buoi === b.ma_buoi).map((k) => k.ma_hs));
    return {
      ma_buoi: b.ma_buoi,
      ngay: b.ngay,
      ma_lop: b.ma_lop,
      ten_lop: lops.find((l) => l.ma_lop === b.ma_lop)?.ten_lop ?? "(lớp đã xoá)",
      tieu_de_bai: bai.find((x) => x.ma_bai === b.ma_bai)?.tieu_de ?? "(bài đã xoá)",
      si_so: students.length,
      so_co_mat: countPresentIn(present, b.ma_buoi, students),
      so_bai_tap: bt.filter((t) => t.ma_bai === b.ma_bai).length,
      so_da_nop: students.filter((h) => submitted.has(h.ma_hs)).length,
    };
  });
  const asc = (a: OverviewSession, b: OverviewSession) => a.ngay.localeCompare(b.ngay) || byVi(a.ten_lop, b.ten_lop);
  return {
    hom_nay: rows.filter((r) => r.ngay === today).sort(asc),
    sap_toi: rows.filter((r) => r.ngay > today).sort(asc).slice(0, 5),
    gan_day: rows
      .filter((r) => r.ngay < today)
      .sort((a, b) => -asc(a, b))
      .slice(0, 10),
    co_lop: lops.length > 0,
  };
}

// ---------- Lưới điểm danh tháng ----------

export interface AttendancePageData {
  lop: Lop[];
  /** "" nếu chưa có lớp nào. */
  ma_lop: string;
  ten_lop: string;
  /** YYYY-MM */
  thang: string;
  grid: AttendanceGrid | null;
}

export async function getAttendanceGrid(
  repo: Repo,
  input: { ma_lop?: string; thang: string },
): Promise<AttendancePageData> {
  const [lops, buoi, bai, hs, dd] = await Promise.all([
    repo.list("lop"),
    repo.list("buoiHoc"),
    repo.list("baiHoc"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
  ]);
  const sorted = sortClasses(lops);
  const lop = sorted.find((l) => l.ma_lop === input.ma_lop) ?? sorted[0];
  if (!lop) return { lop: [], ma_lop: "", ten_lop: "", thang: input.thang, grid: null };
  const sessions: GridSession[] = buoi
    .filter((b) => b.ma_lop === lop.ma_lop && b.ngay.startsWith(`${input.thang}-`))
    .sort((a, b) => a.ngay.localeCompare(b.ngay) || a.ma_buoi.localeCompare(b.ma_buoi))
    .map((b) => ({
      ma_buoi: b.ma_buoi,
      ngay: b.ngay,
      tieu_de_bai: bai.find((x) => x.ma_bai === b.ma_bai)?.tieu_de ?? "(bài đã xoá)",
    }));
  const grid = buildAttendanceGrid({
    sessions,
    students: hs.filter((h) => h.ma_lop === lop.ma_lop),
    log: dd,
  });
  return { lop: sorted, ma_lop: lop.ma_lop, ten_lop: lop.ten_lop, thang: input.thang, grid };
}

/**
 * Giáo viên tick (co_mat = true) / bỏ tick (false).
 * Luôn THÊM một dòng theo trạng thái mong muốn — không xoá, không đọc trạng thái cũ
 * (dòng mới nhất quyết định; dòng thừa vô hại, tránh lỗi do cache log).
 */
export async function setAttendance(
  repo: Repo,
  input: { ma_buoi: string; ma_hs: string; co_mat: boolean },
  now: Date,
): Promise<void> {
  const [buoi, hs] = await Promise.all([repo.list("buoiHoc"), repo.list("hocSinh")]);
  const b = buoi.find((x) => x.ma_buoi === input.ma_buoi);
  if (!b) throw new AppError(404, "Không tìm thấy buổi học.");
  const h = hs.find((x) => x.ma_hs === input.ma_hs && x.ma_lop === b.ma_lop);
  if (!h) throw new AppError(404, "Không tìm thấy học sinh trong lớp này.");
  await repo.append("diemDanh", {
    thoi_gian: toVnIso(now),
    ma_buoi: b.ma_buoi,
    ngay: b.ngay,
    ma_lop: b.ma_lop,
    ma_hs: h.ma_hs,
    ho_ten: h.ho_ten,
    nguon: input.co_mat ? "giao_vien" : NGUON_HUY,
  });
}

export function attendanceCsv(data: AttendancePageData): { filename: string; rows: CsvCell[][] } {
  if (!data.grid) throw new AppError(404, "Chưa có lớp nào để xuất.");
  const { sessions, rows, tong_theo_buoi } = data.grid;
  return {
    filename: `Điểm danh ${data.ten_lop} ${data.thang}.csv`,
    rows: [
      ["STT", "Họ tên", ...sessions.map((s) => s.ngay), "Tổng"],
      ...rows.map((r, i) => [
        i + 1,
        r.da_xoa ? `${r.ho_ten} (đã xoá)` : r.ho_ten,
        ...r.cells.map((c) => (c ? "x" : "")),
        r.tong,
      ]),
      ["", "Có mặt", ...tong_theo_buoi, ""],
    ],
  };
}

// ---------- Kết quả ----------

/** Giá trị `buoi` nghĩa là mọi buổi của lớp. */
export const ALL_SESSIONS = "tat-ca";

export interface ResultAttempt {
  lan_thu: number;
  thoi_gian: string;
  ma_buoi: string;
  ngay_buoi: string;
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  chi_tiet: ChiTietCau[];
}

export interface ResultRow {
  ma_hs: string;
  ho_ten: string;
  da_xoa: boolean;
  so_lan: number;
  cao_nhat: number | null;
  gan_nhat: number | null;
  so_cau_dung_gan_nhat: number | null;
  tong_so_cau_gan_nhat: number | null;
  /** thoi_gian của lần gần nhất */
  lan_cuoi: string | null;
  /** Sắp theo lan_thu tăng dần. */
  attempts: ResultAttempt[];
}

export interface ResultsData {
  lop: Lop[];
  ma_lop: string;
  ten_lop: string;
  buoi: { ma_buoi: string; ngay: string; tieu_de_bai: string }[];
  /** ALL_SESSIONS, mã buổi, hoặc "" nếu lớp chưa có buổi nào. */
  ma_buoi: string;
  baiTap: { ma_bt: string; ten: string }[];
  /** "" nếu không có bài tập. */
  ma_bt: string;
  ten_bt: string;
  cauHoi: CauHoi[];
  rows: ResultRow[];
  si_so: number;
  so_da_nop: number;
}

export async function getResults(
  repo: Repo,
  input: { lop?: string; buoi?: string; bt?: string },
): Promise<ResultsData> {
  const [lops, buoiAll, bai, bt, ch, hs, kq] = await Promise.all([
    repo.list("lop"),
    repo.list("buoiHoc"),
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("cauHoi"),
    repo.list("hocSinh"),
    repo.list("ketQua"),
  ]);
  const sorted = sortClasses(lops);
  const lop = sorted.find((l) => l.ma_lop === input.lop) ?? sorted[0];
  const empty: ResultsData = {
    lop: sorted,
    ma_lop: lop?.ma_lop ?? "",
    ten_lop: lop?.ten_lop ?? "",
    buoi: [],
    ma_buoi: "",
    baiTap: [],
    ma_bt: "",
    ten_bt: "",
    cauHoi: [],
    rows: [],
    si_so: 0,
    so_da_nop: 0,
  };
  if (!lop) return empty;

  const tenBai = (ma_bai: string) => bai.find((x) => x.ma_bai === ma_bai)?.tieu_de ?? "(bài đã xoá)";
  const classSessions = buoiAll
    .filter((b) => b.ma_lop === lop.ma_lop)
    .sort((a, b) => b.ngay.localeCompare(a.ngay) || a.ma_buoi.localeCompare(b.ma_buoi));
  const buoiOpts = classSessions.map((b) => ({ ma_buoi: b.ma_buoi, ngay: b.ngay, tieu_de_bai: tenBai(b.ma_bai) }));
  const ma_buoi =
    input.buoi === ALL_SESSIONS
      ? ALL_SESSIONS
      : (classSessions.find((b) => b.ma_buoi === input.buoi) ?? classSessions[0])?.ma_buoi ?? "";
  const scope = ma_buoi === ALL_SESSIONS ? classSessions : classSessions.filter((b) => b.ma_buoi === ma_buoi);

  const lessonIds = new Set(scope.map((b) => b.ma_bai));
  const btOpts = bt
    .filter((t) => lessonIds.has(t.ma_bai))
    .map((t) => ({ ma_bt: t.ma_bt, ten: lessonIds.size > 1 ? `${t.tieu_de} (${tenBai(t.ma_bai)})` : t.tieu_de }));
  const chosen = btOpts.find((t) => t.ma_bt === input.bt) ?? btOpts[0];
  const students = hs.filter((h) => h.ma_lop === lop.ma_lop);
  const base = { ...empty, buoi: buoiOpts, ma_buoi, baiTap: btOpts, si_so: students.length };
  if (!chosen) return base;

  const sessionIds = new Set(scope.map((b) => b.ma_buoi));
  const ngayOf = new Map(classSessions.map((b) => [b.ma_buoi, b.ngay]));
  const results = kq.filter((k) => k.ma_bt === chosen.ma_bt && sessionIds.has(k.ma_buoi));

  const people = new Map<string, { ma_hs: string; ho_ten: string; da_xoa: boolean }>(
    students.map((h) => [h.ma_hs, { ma_hs: h.ma_hs, ho_ten: h.ho_ten, da_xoa: false }]),
  );
  for (const r of results) {
    if (!people.has(r.ma_hs)) people.set(r.ma_hs, { ma_hs: r.ma_hs, ho_ten: r.ho_ten, da_xoa: true });
  }

  const rows: ResultRow[] = [...people.values()]
    .map((p) => {
      const mine = results
        .filter((r) => r.ma_hs === p.ma_hs)
        .sort((a, b) => a.lan_thu - b.lan_thu || a.thoi_gian.localeCompare(b.thoi_gian));
      const s = summarizeAttempts(mine);
      return {
        ...p,
        so_lan: s.so_lan,
        cao_nhat: s.cao_nhat?.diem ?? null,
        gan_nhat: s.gan_nhat?.diem ?? null,
        so_cau_dung_gan_nhat: s.gan_nhat?.so_cau_dung ?? null,
        tong_so_cau_gan_nhat: s.gan_nhat?.tong_so_cau ?? null,
        lan_cuoi: s.gan_nhat?.thoi_gian ?? null,
        attempts: mine.map((r) => ({
          lan_thu: r.lan_thu,
          thoi_gian: r.thoi_gian,
          ma_buoi: r.ma_buoi,
          ngay_buoi: ngayOf.get(r.ma_buoi) ?? "",
          diem: r.diem,
          so_cau_dung: r.so_cau_dung,
          tong_so_cau: r.tong_so_cau,
          chi_tiet: r.chi_tiet,
        })),
      };
    })
    .sort((a, b) => Number(a.da_xoa) - Number(b.da_xoa) || byVi(a.ho_ten, b.ho_ten));

  return {
    ...base,
    ma_bt: chosen.ma_bt,
    ten_bt: chosen.ten,
    cauHoi: ch.filter((q) => q.ma_bt === chosen.ma_bt).sort((a, b) => a.thu_tu - b.thu_tu),
    rows,
    so_da_nop: rows.filter((r) => !r.da_xoa && r.so_lan > 0).length,
  };
}

export function resultsCsv(data: ResultsData): { filename: string; rows: CsvCell[][] } {
  if (!data.ma_bt) throw new AppError(404, "Chưa có bài tập nào để xuất.");
  const phamVi = data.ma_buoi === ALL_SESSIONS ? "tất cả buổi" : (data.buoi.find((b) => b.ma_buoi === data.ma_buoi)?.ngay ?? "");
  return {
    filename: `Kết quả ${data.ten_lop} ${data.ten_bt} ${phamVi}.csv`,
    rows: [
      ["STT", "Họ tên", "Số lần nộp", "Điểm cao nhất", "Điểm gần nhất", "Số câu đúng (lần gần nhất)", "Tổng số câu", "Nộp lần cuối"],
      ...data.rows.map((r, i) => [
        i + 1,
        r.da_xoa ? `${r.ho_ten} (đã xoá)` : r.ho_ten,
        r.so_lan,
        r.cao_nhat,
        r.gan_nhat,
        r.so_cau_dung_gan_nhat,
        r.tong_so_cau_gan_nhat,
        r.lan_cuoi ? formatCsvDateTime(r.lan_cuoi) : "Chưa nộp",
      ]),
    ],
  };
}
