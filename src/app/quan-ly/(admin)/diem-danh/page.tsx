import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { getAttendanceGrid } from "@/lib/admin/reports";
import { requireTeacherPage } from "@/lib/auth/guard";
import { normalizeMonth, toVnMonth } from "@/lib/domain/time";
import { AttendanceClient } from "./attendance-client";

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ lop?: string; thang?: string }>;
}) {
  await requireTeacherPage();
  const sp = await searchParams;
  const now = new Date();
  const thang = normalizeMonth(sp.thang, now);
  const res = await loadPageData((repo) => getAttendanceGrid(repo, { ma_lop: sp.lop, thang }));
  if (!res.ok) return <Notice error={res.message} />;
  // key: đổi lớp/tháng -> trạng thái tạm (lỗi, ghi đè) được làm mới
  return <AttendanceClient key={`${res.data.ma_lop}|${res.data.thang}`} data={res.data} currentMonth={toVnMonth(now)} />;
}
