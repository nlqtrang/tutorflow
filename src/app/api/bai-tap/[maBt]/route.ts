import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { studentQuerySchema } from "@/lib/student/schemas";
import { getExerciseForStudent } from "@/lib/student/service";

export async function GET(req: Request, ctx: { params: Promise<{ maBt: string }> }) {
  return handle(async () => {
    const { maBt } = await ctx.params;
    const sp = new URL(req.url).searchParams;
    const input = studentQuerySchema.parse({ ma_buoi: sp.get("ma_buoi") ?? "", ma_hs: sp.get("ma_hs") ?? "" });
    return getExerciseForStudent(getRepo(), { ...input, ma_bt: maBt });
  });
}
