import type { CauHoi, ChiTietCau, Option, XemDapAn } from "./types";
import { OPTIONS } from "./types";

export interface PublicOption {
  key: Option;
  text: string;
}

/** Câu hỏi gửi cho học sinh: KHÔNG có đáp án đúng. */
export interface PublicQuestion {
  thu_tu: number;
  noi_dung: string;
  options: PublicOption[];
}

export interface ReviewItem extends PublicQuestion {
  chon: Option | null;
  dap_an: Option;
  dung: boolean;
}

export function toPublicQuestion(q: CauHoi): PublicQuestion {
  return {
    thu_tu: q.thu_tu,
    noi_dung: q.noi_dung,
    options: OPTIONS.filter((k) => q[k].trim() !== "").map((k) => ({ key: k, text: q[k] })),
  };
}

/** Dữ liệu xem lại sau khi nộp; null nếu chế độ không cho xem đáp án. */
export function buildReview(
  mode: XemDapAn,
  questions: CauHoi[],
  chiTiet: ChiTietCau[],
): ReviewItem[] | null {
  if (mode === "khong") return null;
  const byThuTu = new Map(chiTiet.map((c) => [c.thu_tu, c]));
  return [...questions]
    .sort((a, b) => a.thu_tu - b.thu_tu)
    .map((q) => {
      const c = byThuTu.get(q.thu_tu);
      return { ...toPublicQuestion(q), chon: c?.chon ?? null, dap_an: q.dap_an, dung: c?.dung ?? false };
    });
}
