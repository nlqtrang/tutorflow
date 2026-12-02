import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { getExerciseEditor } from "@/lib/admin/service";
import { requireTeacherPage } from "@/lib/auth/guard";
import { ExerciseEditor } from "./exercise-editor";

export default async function ExerciseEditorPage({ params }: { params: Promise<{ maBt: string }> }) {
  await requireTeacherPage();
  const { maBt } = await params;
  const res = await loadPageData((repo) => getExerciseEditor(repo, maBt));
  if (!res.ok) return <Notice error={res.message} />;
  return <ExerciseEditor {...res.data} />;
}
