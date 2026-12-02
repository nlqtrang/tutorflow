import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { getOverview } from "@/lib/admin/reports";
import { requireTeacherPage } from "@/lib/auth/guard";
import { toVnDate } from "@/lib/domain/time";
import { OverviewClient } from "./overview-client";

export default async function OverviewPage() {
  await requireTeacherPage();
  const today = toVnDate(new Date());
  const res = await loadPageData((repo) => getOverview(repo, today));
  if (!res.ok) return <Notice error={res.message} />;
  return <OverviewClient overview={res.data} today={today} />;
}
