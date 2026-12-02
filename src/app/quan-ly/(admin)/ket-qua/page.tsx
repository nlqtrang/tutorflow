import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { getResults } from "@/lib/admin/reports";
import { requireTeacherPage } from "@/lib/auth/guard";
import { ResultsClient } from "./results-client";

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ lop?: string; buoi?: string; bt?: string }>;
}) {
  await requireTeacherPage();
  const sp = await searchParams;
  const res = await loadPageData((repo) => getResults(repo, { lop: sp.lop, buoi: sp.buoi, bt: sp.bt }));
  if (!res.ok) return <Notice error={res.message} />;
  return <ResultsClient data={res.data} />;
}
