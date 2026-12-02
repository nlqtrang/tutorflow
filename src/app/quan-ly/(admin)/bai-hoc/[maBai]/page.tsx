import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { getLessonDetail } from "@/lib/admin/service";
import { requireTeacherPage } from "@/lib/auth/guard";
import { LessonDetailClient } from "./lesson-detail-client";

export default async function LessonDetailPage({ params }: { params: Promise<{ maBai: string }> }) {
  await requireTeacherPage();
  const { maBai } = await params;
  const res = await loadPageData((repo) => getLessonDetail(repo, maBai));
  if (!res.ok) return <Notice error={res.message} />;
  return <LessonDetailClient baiHoc={res.data.baiHoc} baiTap={res.data.baiTap} />;
}
