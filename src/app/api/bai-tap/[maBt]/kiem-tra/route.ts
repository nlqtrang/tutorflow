import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { checkAnswerSchema } from "@/lib/student/schemas";
import { checkAnswer } from "@/lib/student/service";

export async function POST(req: Request, ctx: { params: Promise<{ maBt: string }> }) {
  return handle(async () => {
    const { maBt } = await ctx.params;
    const body = checkAnswerSchema.parse(await req.json());
    return checkAnswer(getRepo(), { ...body, ma_bt: maBt });
  });
}
