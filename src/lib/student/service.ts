import { attemptsLeft, canSubmit, gradeSubmission, type Answers } from "@/lib/domain/grading";
import { buildReview, toPublicQuestion, type PublicQuestion, type ReviewItem } from "@/lib/domain/reveal";
import { toVnIso } from "@/lib/domain/time";
import type { BaiHoc, BaiTap, BuoiHoc, CauHoi, HocSinh, KetQua, Lop, Option, XemDapAn } from "@/lib/domain/types";
import { parseYoutubeId } from "@/lib/domain/youtube";
import { AppError } from "@/lib/errors";
import type { Repo } from "@/lib/repo/repo";

export interface SessionView {
  buoi: BuoiHoc;
  lop: Lop;
  baiHoc: BaiHoc;
  youtubeId: string | null;
  hocSinh: { ma_hs: string; ho_ten: string }[];
  baiTap: { ma_bt: string; tieu_de: string; so_cau: number; xem_dap_an: XemDapAn; so_lan_toi_da: number }[];
}

export interface ExerciseStatus {
  da_lam: number;
  con_lai: number | null;
  diem_gan_nhat: number | null;
}

export interface LastAttempt {
  lan_thu: number;
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  review: ReviewItem[] | null;
}

export interface ExerciseView {
  ma_bt: string;
  tieu_de: string;
  xem_dap_an: XemDapAn;
  so_lan_toi_da: number;
  questions: PublicQuestion[];
  da_lam: number;
  con_lai: number | null;
  lan_gan_nhat: LastAttempt | null;
}

export interface SubmitResult {
  lan_thu: number;
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  con_lai: number | null;
  review: ReviewItem[] | null;
}

const MSG = {
  sessionNotFound: "Link không đúng, hãy hỏi lại thầy cô.",
  sessionBroken: "Buổi học này chưa được cài đặt đầy đủ, hãy báo thầy cô.",
  studentNotInClass: "Không tìm thấy tên bạn trong lớp này.",
  exerciseNotFound: "Không tìm thấy bài tập này.",
  questionNotFound: "Không tìm thấy câu hỏi.",
  noPerQuestion: "Bài này không cho xem đáp án từng câu.",
  noQuestions: "Bài tập chưa có câu hỏi.",
  noAttemptsLeft: "Bạn đã hết lượt làm bài này.",
} as const;

async function findSession(repo: Repo, maBuoi: string): Promise<BuoiHoc> {
  const buoi = (await repo.list("buoiHoc")).find((b) => b.ma_buoi === maBuoi);
  if (!buoi) throw new AppError(404, MSG.sessionNotFound);
  return buoi;
}

async function findStudent(repo: Repo, buoi: BuoiHoc, maHs: string): Promise<HocSinh> {
  const student = (await repo.list("hocSinh")).find((h) => h.ma_hs === maHs && h.ma_lop === buoi.ma_lop);
  if (!student) throw new AppError(400, MSG.studentNotInClass);
  return student;
}

async function loadExercise(
  repo: Repo,
  maBuoi: string,
  maBt: string,
): Promise<{ buoi: BuoiHoc; baiTap: BaiTap; questions: CauHoi[] }> {
  const buoi = await findSession(repo, maBuoi);
  const [exercises, allQuestions] = await Promise.all([repo.list("baiTap"), repo.list("cauHoi")]);
  const baiTap = exercises.find((t) => t.ma_bt === maBt && t.ma_bai === buoi.ma_bai);
  if (!baiTap) throw new AppError(404, MSG.exerciseNotFound);
  const questions = allQuestions.filter((q) => q.ma_bt === maBt).sort((a, b) => a.thu_tu - b.thu_tu);
  return { buoi, baiTap, questions };
}

function attemptsOf(results: KetQua[], maBt: string, maHs: string): KetQua[] {
  return results.filter((r) => r.ma_bt === maBt && r.ma_hs === maHs);
}

function latest(attempts: KetQua[]): KetQua | null {
  return attempts.reduce<KetQua | null>((best, r) => (!best || r.lan_thu > best.lan_thu ? r : best), null);
}

export async function getSessionView(repo: Repo, maBuoi: string): Promise<SessionView> {
  const buoi = await findSession(repo, maBuoi);
  const [lops, students, lessons, exercises, questions] = await Promise.all([
    repo.list("lop"),
    repo.list("hocSinh"),
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("cauHoi"),
  ]);
  const lop = lops.find((l) => l.ma_lop === buoi.ma_lop);
  const baiHoc = lessons.find((b) => b.ma_bai === buoi.ma_bai);
  if (!lop || !baiHoc) throw new AppError(404, MSG.sessionBroken);

  return {
    buoi,
    lop,
    baiHoc,
    youtubeId: parseYoutubeId(baiHoc.youtube_url),
    hocSinh: students
      .filter((h) => h.ma_lop === lop.ma_lop)
      .map(({ ma_hs, ho_ten }) => ({ ma_hs, ho_ten }))
      .sort((a, b) => a.ho_ten.localeCompare(b.ho_ten, "vi")),
    baiTap: exercises
      .filter((t) => t.ma_bai === baiHoc.ma_bai)
      .map((t) => ({
        ma_bt: t.ma_bt,
        tieu_de: t.tieu_de,
        xem_dap_an: t.xem_dap_an,
        so_lan_toi_da: t.so_lan_toi_da,
        so_cau: questions.filter((q) => q.ma_bt === t.ma_bt).length,
      })),
  };
}

export async function checkIn(
  repo: Repo,
  input: { ma_buoi: string; ma_hs: string },
  now: Date,
): Promise<{ thoi_gian: string }> {
  const buoi = await findSession(repo, input.ma_buoi);
  const student = await findStudent(repo, buoi, input.ma_hs);
  const thoi_gian = toVnIso(now);
  await repo.append("diemDanh", {
    thoi_gian,
    ma_buoi: buoi.ma_buoi,
    ngay: buoi.ngay,
    ma_lop: buoi.ma_lop,
    ma_hs: student.ma_hs,
    ho_ten: student.ho_ten,
    nguon: "hoc_sinh",
  });
  return { thoi_gian };
}

export async function getExerciseForStudent(
  repo: Repo,
  input: { ma_buoi: string; ma_bt: string; ma_hs: string },
): Promise<ExerciseView> {
  const { buoi, baiTap, questions } = await loadExercise(repo, input.ma_buoi, input.ma_bt);
  const student = await findStudent(repo, buoi, input.ma_hs);
  const attempts = attemptsOf(await repo.list("ketQua"), baiTap.ma_bt, student.ma_hs);
  const last = latest(attempts);
  return {
    ma_bt: baiTap.ma_bt,
    tieu_de: baiTap.tieu_de,
    xem_dap_an: baiTap.xem_dap_an,
    so_lan_toi_da: baiTap.so_lan_toi_da,
    questions: questions.map(toPublicQuestion),
    da_lam: attempts.length,
    con_lai: attemptsLeft(baiTap.so_lan_toi_da, attempts.length),
    lan_gan_nhat: last
      ? {
          lan_thu: last.lan_thu,
          diem: last.diem,
          so_cau_dung: last.so_cau_dung,
          tong_so_cau: last.tong_so_cau,
          review: buildReview(baiTap.xem_dap_an, questions, last.chi_tiet),
        }
      : null,
  };
}

export async function checkAnswer(
  repo: Repo,
  input: { ma_buoi: string; ma_bt: string; thu_tu: number; chon: Option },
): Promise<{ dung: boolean; dap_an: Option }> {
  const { baiTap, questions } = await loadExercise(repo, input.ma_buoi, input.ma_bt);
  if (baiTap.xem_dap_an !== "sau_moi_cau") throw new AppError(403, MSG.noPerQuestion);
  const q = questions.find((x) => x.thu_tu === input.thu_tu);
  if (!q) throw new AppError(404, MSG.questionNotFound);
  return { dung: input.chon === q.dap_an, dap_an: q.dap_an };
}

export async function submit(
  repo: Repo,
  input: { ma_buoi: string; ma_bt: string; ma_hs: string; tra_loi: Record<string, Option | null> },
  now: Date,
): Promise<SubmitResult> {
  const { buoi, baiTap, questions } = await loadExercise(repo, input.ma_buoi, input.ma_bt);
  const student = await findStudent(repo, buoi, input.ma_hs);
  if (questions.length === 0) throw new AppError(400, MSG.noQuestions);

  const used = attemptsOf(await repo.list("ketQua"), baiTap.ma_bt, student.ma_hs).length;
  if (!canSubmit(baiTap.so_lan_toi_da, used)) throw new AppError(409, MSG.noAttemptsLeft);

  const answers: Answers = {};
  for (const [k, v] of Object.entries(input.tra_loi)) answers[Number(k)] = v;
  const graded = gradeSubmission(questions, answers);
  const lan_thu = used + 1;

  await repo.append("ketQua", {
    thoi_gian: toVnIso(now),
    ma_buoi: buoi.ma_buoi,
    ma_bt: baiTap.ma_bt,
    ma_hs: student.ma_hs,
    ho_ten: student.ho_ten,
    lan_thu,
    ...graded,
  });

  return {
    lan_thu,
    diem: graded.diem,
    so_cau_dung: graded.so_cau_dung,
    tong_so_cau: graded.tong_so_cau,
    con_lai: attemptsLeft(baiTap.so_lan_toi_da, lan_thu),
    review: buildReview(baiTap.xem_dap_an, questions, graded.chi_tiet),
  };
}

export async function getSessionStatus(
  repo: Repo,
  input: { ma_buoi: string; ma_hs: string },
): Promise<Record<string, ExerciseStatus>> {
  const buoi = await findSession(repo, input.ma_buoi);
  const [exercises, results] = await Promise.all([repo.list("baiTap"), repo.list("ketQua")]);
  const status: Record<string, ExerciseStatus> = {};
  for (const t of exercises.filter((x) => x.ma_bai === buoi.ma_bai)) {
    const attempts = attemptsOf(results, t.ma_bt, input.ma_hs);
    status[t.ma_bt] = {
      da_lam: attempts.length,
      con_lai: attemptsLeft(t.so_lan_toi_da, attempts.length),
      diem_gan_nhat: latest(attempts)?.diem ?? null,
    };
  }
  return status;
}
