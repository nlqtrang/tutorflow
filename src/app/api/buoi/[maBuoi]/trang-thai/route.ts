import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { studentQuerySchema } from "@/lib/student/schemas";
import { getSessionStatus } from "@/lib/student/service";

export async function GET(req: Request, ctx: { params: Promise<{ maBuoi: string }> }) {
  return handle(async () => {
    const { maBuoi } = await ctx.params;
    const sp = new URL(req.url).searchParams;
    const input = studentQuerySchema.parse({ ma_buoi: maBuoi, ma_hs: sp.get("ma_hs") ?? "" });
    return getSessionStatus(getRepo(), input);
  });
}
