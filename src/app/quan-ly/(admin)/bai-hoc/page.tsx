import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { listLessons } from "@/lib/admin/service";
import { requireTeacherPage } from "@/lib/auth/guard";
import { LessonListClient } from "./lesson-list-client";

export default async function LessonsPage() {
  await requireTeacherPage();
  const res = await loadPageData(listLessons);
  if (!res.ok) return <Notice error={res.message} />;
  return <LessonListClient lessons={res.data} />;
}
