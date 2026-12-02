import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { checkInSchema } from "@/lib/student/schemas";
import { checkIn } from "@/lib/student/service";

export async function POST(req: Request) {
  return handle(async () => {
    const body = checkInSchema.parse(await req.json());
    return checkIn(getRepo(), body, new Date());
  });
}
