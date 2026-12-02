import type { NextRequest } from "next/server";
import { getResults, resultsCsv } from "@/lib/admin/reports";
import { csvResponse } from "@/lib/api/csv-response";
import { toErrorResponse } from "@/lib/api/http";
import { requireTeacherAction } from "@/lib/auth/guard";
import { toCsv } from "@/lib/domain/csv";
import { getRepo } from "@/lib/repo";

export async function GET(req: NextRequest) {
  try {
    await requireTeacherAction();
    const sp = req.nextUrl.searchParams;
    const data = await getResults(getRepo(), {
      lop: sp.get("lop") ?? undefined,
      buoi: sp.get("buoi") ?? undefined,
      bt: sp.get("bt") ?? undefined,
    });
    const { filename, rows } = resultsCsv(data);
    return csvResponse(toCsv(rows), filename);
  } catch (e) {
    return toErrorResponse(e);
  }
}
