import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { getClassDetail } from "@/lib/admin/service";
import { requireTeacherPage } from "@/lib/auth/guard";
import { ClassDetailClient } from "./class-detail-client";

export default async function ClassDetailPage({ params }: { params: Promise<{ maLop: string }> }) {
  await requireTeacherPage();
  const { maLop } = await params;
  const res = await loadPageData((repo) => getClassDetail(repo, maLop));
  if (!res.ok) return <Notice error={res.message} />;
  return <ClassDetailClient lop={res.data.lop} hocSinh={res.data.hocSinh} />;
}
