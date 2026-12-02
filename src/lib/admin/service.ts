import { countPresentFor, countPresentIn, presentSet } from "@/lib/domain/attendance";
import { newId } from "@/lib/domain/ids";
import type { BaiHoc, BaiTap, BuoiHoc, CauHoi, HocSinh, Lop, Option } from "@/lib/domain/types";
import { OPTIONS } from "@/lib/domain/types";
import { parseYoutubeId } from "@/lib/domain/youtube";
import { AppError } from "@/lib/errors";
import type { Repo } from "@/lib/repo/repo";
import type { SaveExerciseInput } from "./schemas";

const byVi = (a: string, b: string) => a.localeCompare(b, "vi");

function notFound(what: string): never {
  throw new AppError(404, `Không tìm thấy ${what}.`);
}

// ---------- Lớp ----------

export interface ClassRow extends Lop {
  so_hs: number;
  so_buoi: number;
}

export async function listClasses(repo: Repo): Promise<ClassRow[]> {
  const [lops, hs, buoi] = await Promise.all([repo.list("lop"), repo.list("hocSinh"), repo.list("buoiHoc")]);
  return lops
    .map((l) => ({
      ...l,
      so_hs: hs.filter((h) => h.ma_lop === l.ma_lop).length,
      so_buoi: buoi.filter((b) => b.ma_lop === l.ma_lop).length,
    }))
    .sort((a, b) => byVi(a.ten_lop, b.ten_lop));
}

export async function createClass(repo: Repo, ten_lop: string): Promise<Lop> {
  const lop: Lop = { ma_lop: newId(), ten_lop };
  await repo.append("lop", lop);
  return lop;
}

export async function renameClass(repo: Repo, ma_lop: string, ten_lop: string): Promise<void> {
  if ((await repo.updateWhere("lop", (l) => l.ma_lop === ma_lop, { ten_lop })) === 0) notFound("lớp");
}

export async function deleteClass(repo: Repo, ma_lop: string): Promise<void> {
  const [hs, buoi] = await Promise.all([repo.list("hocSinh"), repo.list("buoiHoc")]);
  const soHs = hs.filter((h) => h.ma_lop === ma_lop).length;
  const soBuoi = buoi.filter((b) => b.ma_lop === ma_lop).length;
  if (soHs > 0 || soBuoi > 0) {
    throw new AppError(409, `Lớp còn ${soHs} học sinh và ${soBuoi} buổi học. Hãy xoá chúng trước khi xoá lớp.`);
  }
  if ((await repo.removeWhere("lop", (l) => l.ma_lop === ma_lop)) === 0) notFound("lớp");
}

// ---------- Học sinh ----------

export interface StudentRow extends HocSinh {
  so_diem_danh: number;
  so_bai_nop: number;
}

export async function getClassDetail(repo: Repo, ma_lop: string): Promise<{ lop: Lop; hocSinh: StudentRow[] }> {
  const [lops, hs, dd, kq] = await Promise.all([
    repo.list("lop"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
    repo.list("ketQua"),
  ]);
  const lop = lops.find((l) => l.ma_lop === ma_lop) ?? notFound("lớp");
  const present = presentSet(dd);
  const hocSinh = hs
    .filter((h) => h.ma_lop === ma_lop)
    .map((h) => ({
      ...h,
      so_diem_danh: countPresentFor(present, h.ma_hs),
      so_bai_nop: kq.filter((k) => k.ma_hs === h.ma_hs).length,
    }))
    .sort((a, b) => byVi(a.ho_ten, b.ho_ten));
  return { lop, hocSinh };
}

/** Thêm nhiều học sinh; bỏ dòng trống. Trả về số học sinh đã thêm. */
export async function addStudents(repo: Repo, ma_lop: string, names: string[]): Promise<number> {
  const lops = await repo.list("lop");
  if (!lops.some((l) => l.ma_lop === ma_lop)) notFound("lớp");
  const rows: HocSinh[] = names
    .map((n) => n.replace(/\s+/g, " ").trim())
    .filter((n) => n.length > 0)
    .map((ho_ten) => ({ ma_hs: newId(), ma_lop, ho_ten }));
  if (rows.length === 0) throw new AppError(400, "Hãy nhập ít nhất một tên.");
  await repo.appendMany("hocSinh", rows);
  return rows.length;
}

export async function renameStudent(repo: Repo, ma_hs: string, ho_ten: string): Promise<void> {
  if ((await repo.updateWhere("hocSinh", (h) => h.ma_hs === ma_hs, { ho_ten })) === 0) notFound("học sinh");
}

export async function deleteStudent(repo: Repo, ma_hs: string): Promise<void> {
  if ((await repo.removeWhere("hocSinh", (h) => h.ma_hs === ma_hs)) === 0) notFound("học sinh");
}

// ---------- Bài học ----------

function normalizeYoutube(url: string): string {
  if (url === "") return "";
  const id = parseYoutubeId(url);
  if (!id) throw new AppError(400, "Link YouTube không hợp lệ.");
  return `https://www.youtube.com/watch?v=${id}`;
}

export interface LessonRow extends BaiHoc {
  so_bai_tap: number;
  so_buoi: number;
}

export async function listLessons(repo: Repo): Promise<LessonRow[]> {
  const [bai, bt, buoi] = await Promise.all([repo.list("baiHoc"), repo.list("baiTap"), repo.list("buoiHoc")]);
  return bai
    .map((b) => ({
      ...b,
      so_bai_tap: bt.filter((t) => t.ma_bai === b.ma_bai).length,
      so_buoi: buoi.filter((s) => s.ma_bai === b.ma_bai).length,
    }))
    .sort((a, b) => byVi(a.tieu_de, b.tieu_de));
}

export async function createLesson(repo: Repo, input: { tieu_de: string; youtube_url: string }): Promise<BaiHoc> {
  const bai: BaiHoc = { ma_bai: newId(), tieu_de: input.tieu_de, youtube_url: normalizeYoutube(input.youtube_url) };
  await repo.append("baiHoc", bai);
  return bai;
}

export async function updateLesson(
  repo: Repo,
  input: { ma_bai: string; tieu_de: string; youtube_url: string },
): Promise<void> {
  const patch = { tieu_de: input.tieu_de, youtube_url: normalizeYoutube(input.youtube_url) };
  if ((await repo.updateWhere("baiHoc", (b) => b.ma_bai === input.ma_bai, patch)) === 0) notFound("bài học");
}

export async function deleteLesson(repo: Repo, ma_bai: string): Promise<void> {
  const [bt, buoi] = await Promise.all([repo.list("baiTap"), repo.list("buoiHoc")]);
  const soBt = bt.filter((t) => t.ma_bai === ma_bai).length;
  const soBuoi = buoi.filter((b) => b.ma_bai === ma_bai).length;
  if (soBt > 0 || soBuoi > 0) {
    throw new AppError(409, `Bài học còn ${soBt} bài tập và ${soBuoi} buổi học. Hãy xoá chúng trước.`);
  }
  if ((await repo.removeWhere("baiHoc", (b) => b.ma_bai === ma_bai)) === 0) notFound("bài học");
}

export interface ExerciseRow extends BaiTap {
  so_cau: number;
  so_bai_nop: number;
}

export async function getLessonDetail(
  repo: Repo,
  ma_bai: string,
): Promise<{ baiHoc: BaiHoc; youtubeId: string | null; baiTap: ExerciseRow[] }> {
  const [bai, bt, ch, kq] = await Promise.all([
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("cauHoi"),
    repo.list("ketQua"),
  ]);
  const baiHoc = bai.find((b) => b.ma_bai === ma_bai) ?? notFound("bài học");
  return {
    baiHoc,
    youtubeId: parseYoutubeId(baiHoc.youtube_url),
    baiTap: bt
      .filter((t) => t.ma_bai === ma_bai)
      .map((t) => ({
        ...t,
        so_cau: ch.filter((q) => q.ma_bt === t.ma_bt).length,
        so_bai_nop: kq.filter((k) => k.ma_bt === t.ma_bt).length,
      })),
  };
}

// ---------- Bài tập ----------

export async function createExercise(repo: Repo, ma_bai: string, tieu_de: string): Promise<BaiTap> {
  const bai = await repo.list("baiHoc");
  if (!bai.some((b) => b.ma_bai === ma_bai)) notFound("bài học");
  const bt: BaiTap = { ma_bt: newId(), ma_bai, tieu_de, xem_dap_an: "sau_khi_nop", so_lan_toi_da: 1 };
  await repo.append("baiTap", bt);
  return bt;
}

export interface ExerciseEditorData {
  baiTap: BaiTap;
  baiHoc: BaiHoc;
  cauHoi: CauHoi[];
  so_bai_nop: number;
}

export async function getExerciseEditor(repo: Repo, ma_bt: string): Promise<ExerciseEditorData> {
  const [bt, bai, ch, kq] = await Promise.all([
    repo.list("baiTap"),
    repo.list("baiHoc"),
    repo.list("cauHoi"),
    repo.list("ketQua"),
  ]);
  const baiTap = bt.find((t) => t.ma_bt === ma_bt) ?? notFound("bài tập");
  const baiHoc = bai.find((b) => b.ma_bai === baiTap.ma_bai) ?? notFound("bài học");
  return {
    baiTap,
    baiHoc,
    cauHoi: ch.filter((q) => q.ma_bt === ma_bt).sort((a, b) => a.thu_tu - b.thu_tu),
    so_bai_nop: kq.filter((k) => k.ma_bt === ma_bt).length,
  };
}

export async function saveExercise(repo: Repo, input: SaveExerciseInput): Promise<void> {
  input.questions.forEach((q, i) => {
    const filled = OPTIONS.filter((k: Option) => q[k] !== "");
    if (filled.length < 2) throw new AppError(400, `Câu ${i + 1}: cần ít nhất 2 đáp án.`);
    if (q[q.dap_an] === "") throw new AppError(400, `Câu ${i + 1}: đáp án đúng (${q.dap_an}) đang để trống.`);
  });
  const updated = await repo.updateWhere("baiTap", (t) => t.ma_bt === input.ma_bt, {
    tieu_de: input.tieu_de,
    xem_dap_an: input.xem_dap_an,
    so_lan_toi_da: input.so_lan_toi_da,
  });
  if (updated === 0) notFound("bài tập");
  const rows: CauHoi[] = input.questions.map((q, i) => ({ ma_bt: input.ma_bt, thu_tu: i + 1, ...q }));
  await repo.replaceWhere("cauHoi", (q) => q.ma_bt === input.ma_bt, rows);
}

export async function deleteExercise(repo: Repo, ma_bt: string): Promise<string> {
  const bt = (await repo.list("baiTap")).find((t) => t.ma_bt === ma_bt) ?? notFound("bài tập");
  await repo.removeWhere("cauHoi", (q) => q.ma_bt === ma_bt);
  await repo.removeWhere("baiTap", (t) => t.ma_bt === ma_bt);
  return bt.ma_bai;
}

// ---------- Buổi học ----------

export interface SessionRow extends BuoiHoc {
  ten_lop: string;
  tieu_de_bai: string;
  si_so: number;
  so_co_mat: number;
}

export async function listSessions(repo: Repo): Promise<SessionRow[]> {
  const [buoi, lops, bai, hs, dd] = await Promise.all([
    repo.list("buoiHoc"),
    repo.list("lop"),
    repo.list("baiHoc"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
  ]);
  const present = presentSet(dd);
  return buoi
    .map((b) => ({
      ...b,
      ten_lop: lops.find((l) => l.ma_lop === b.ma_lop)?.ten_lop ?? "(lớp đã xoá)",
      tieu_de_bai: bai.find((x) => x.ma_bai === b.ma_bai)?.tieu_de ?? "(bài đã xoá)",
      si_so: hs.filter((h) => h.ma_lop === b.ma_lop).length,
      so_co_mat: countPresentIn(present, b.ma_buoi, hs.filter((h) => h.ma_lop === b.ma_lop)),
    }))
    .sort((a, b) => b.ngay.localeCompare(a.ngay));
}

export async function createSession(
  repo: Repo,
  input: { ma_lop: string; ma_bai: string; ngay: string },
): Promise<BuoiHoc> {
  const [lops, bai] = await Promise.all([repo.list("lop"), repo.list("baiHoc")]);
  if (!lops.some((l) => l.ma_lop === input.ma_lop)) notFound("lớp");
  if (!bai.some((b) => b.ma_bai === input.ma_bai)) notFound("bài học");
  const buoi: BuoiHoc = { ma_buoi: newId(8), ...input };
  await repo.append("buoiHoc", buoi);
  return buoi;
}

export async function deleteSession(repo: Repo, ma_buoi: string): Promise<void> {
  if ((await repo.removeWhere("buoiHoc", (b) => b.ma_buoi === ma_buoi)) === 0) notFound("buổi học");
}

export async function getFormOptions(repo: Repo): Promise<{ lop: Lop[]; baiHoc: BaiHoc[] }> {
  const [lop, baiHoc] = await Promise.all([repo.list("lop"), repo.list("baiHoc")]);
  return {
    lop: lop.sort((a, b) => byVi(a.ten_lop, b.ten_lop)),
    baiHoc: baiHoc.sort((a, b) => byVi(a.tieu_de, b.tieu_de)),
  };
}
