import { z } from "zod";

const id = z.string().trim().min(1).max(64);
const text = (label: string, max = 200) =>
  z.string().trim().min(1, `${label} không được để trống.`).max(max, `${label} quá dài.`);

export const classNameSchema = text("Tên lớp", 100);
export const createClassSchema = z.object({ ten_lop: classNameSchema });
export const renameClassSchema = z.object({ ma_lop: id, ten_lop: classNameSchema });
export const idSchema = id;

export const addStudentsSchema = z.object({
  ma_lop: id,
  names: z.array(z.string()).max(200, "Mỗi lần thêm tối đa 200 học sinh."),
});
export const renameStudentSchema = z.object({ ma_hs: id, ho_ten: text("Họ tên", 100) });

export const lessonSchema = z.object({
  tieu_de: text("Tiêu đề", 200),
  youtube_url: z.string().trim().max(500),
});
export const updateLessonSchema = lessonSchema.extend({ ma_bai: id });

export const createExerciseSchema = z.object({ ma_bai: id, tieu_de: text("Tên bài tập", 200) });

const optionText = z.string().trim().max(500);
export const questionInputSchema = z.object({
  noi_dung: text("Nội dung câu hỏi", 2000),
  A: optionText,
  B: optionText,
  C: optionText,
  D: optionText,
  dap_an: z.enum(["A", "B", "C", "D"]),
});
export const saveExerciseSchema = z.object({
  ma_bt: id,
  tieu_de: text("Tên bài tập", 200),
  xem_dap_an: z.enum(["khong", "sau_moi_cau", "sau_khi_nop"]),
  so_lan_toi_da: z.number().int().min(0).max(100),
  questions: z.array(questionInputSchema).max(200, "Tối đa 200 câu mỗi bài."),
});

export const createSessionSchema = z.object({
  ma_lop: id,
  ma_bai: id,
  ngay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ."),
});

export const setAttendanceSchema = z.object({ ma_buoi: id, ma_hs: id, co_mat: z.boolean() });

export type SaveExerciseInput = z.infer<typeof saveExerciseSchema>;
export type QuestionInput = z.infer<typeof questionInputSchema>;
