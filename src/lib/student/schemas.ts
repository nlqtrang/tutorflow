import { z } from "zod";

const id = z.string().trim().min(1).max(64);
const option = z.enum(["A", "B", "C", "D"]);

export const checkInSchema = z.object({ ma_buoi: id, ma_hs: id });
export const studentQuerySchema = z.object({ ma_buoi: id, ma_hs: id });
export const checkAnswerSchema = z.object({ ma_buoi: id, thu_tu: z.number().int().positive(), chon: option });
export const submitSchema = z.object({
  ma_buoi: id,
  ma_hs: id,
  tra_loi: z.record(z.string(), option.nullable()),
});
