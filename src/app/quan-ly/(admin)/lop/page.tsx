import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { listClasses } from "@/lib/admin/service";
import { requireTeacherPage } from "@/lib/auth/guard";
import { ClassListClient } from "./lop-list-client";

export default async function ClassesPage() {
  await requireTeacherPage();
  const res = await loadPageData(listClasses);
  if (!res.ok) return <Notice error={res.message} />;
  return <ClassListClient classes={res.data} />;
}
