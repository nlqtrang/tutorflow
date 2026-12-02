import type { CauHoi, ChiTietCau, Option } from "./types";

/** Câu trả lời theo thu_tu. */
export type Answers = Record<number, Option | null | undefined>;

export interface GradeResult {
  so_cau_dung: number;
  tong_so_cau: number;
  diem: number;
  chi_tiet: ChiTietCau[];
}

/** Quy về thang 10, làm tròn 2 chữ số thập phân. */
export function scoreOutOf10(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 1000) / 100;
}

export function gradeSubmission(questions: CauHoi[], answers: Answers): GradeResult {
  const sorted = [...questions].sort((a, b) => a.thu_tu - b.thu_tu);
  const chi_tiet = sorted.map((q) => {
    const chon = answers[q.thu_tu] ?? null;
    return { thu_tu: q.thu_tu, chon, dung: chon === q.dap_an };
  });
  const so_cau_dung = chi_tiet.filter((c) => c.dung).length;
  return {
    so_cau_dung,
    tong_so_cau: sorted.length,
    diem: scoreOutOf10(so_cau_dung, sorted.length),
    chi_tiet,
  };
}

/** null = không giới hạn (so_lan_toi_da <= 0). */
export function attemptsLeft(max: number, used: number): number | null {
  if (max <= 0) return null;
  return Math.max(0, max - used);
}

export function canSubmit(max: number, used: number): boolean {
  const left = attemptsLeft(max, used);
  return left === null || left > 0;
}
