import type { NextRequest } from "next/server";
import { attendanceCsv, getAttendanceGrid } from "@/lib/admin/reports";
import { csvResponse } from "@/lib/api/csv-response";
import { toErrorResponse } from "@/lib/api/http";
import { requireTeacherAction } from "@/lib/auth/guard";
import { toCsv } from "@/lib/domain/csv";
import { normalizeMonth } from "@/lib/domain/time";
import { getRepo } from "@/lib/repo";

export async function GET(req: NextRequest) {
  try {
    await requireTeacherAction();
    const sp = req.nextUrl.searchParams;
    const data = await getAttendanceGrid(getRepo(), {
      ma_lop: sp.get("lop") ?? undefined,
      thang: normalizeMonth(sp.get("thang"), new Date()),
    });
    const { filename, rows } = attendanceCsv(data);
    return csvResponse(toCsv(rows), filename);
  } catch (e) {
    return toErrorResponse(e);
  }
}
