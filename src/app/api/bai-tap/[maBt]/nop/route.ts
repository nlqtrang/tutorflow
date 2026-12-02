import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { submitSchema } from "@/lib/student/schemas";
import { submit } from "@/lib/student/service";

export async function POST(req: Request, ctx: { params: Promise<{ maBt: string }> }) {
  return handle(async () => {
    const { maBt } = await ctx.params;
    const body = submitSchema.parse(await req.json());
    return submit(getRepo(), { ...body, ma_bt: maBt }, new Date());
  });
}
