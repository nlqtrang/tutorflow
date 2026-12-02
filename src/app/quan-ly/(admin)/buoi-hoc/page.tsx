import { Notice } from "@/components/admin/ui";
import { loadPageData } from "@/lib/admin/page-data";
import { getFormOptions, listSessions } from "@/lib/admin/service";
import { requireTeacherPage } from "@/lib/auth/guard";
import { toVnDate } from "@/lib/domain/time";
import { SessionManagerClient } from "./session-manager-client";

export default async function SessionsPage() {
  await requireTeacherPage();
  const res = await loadPageData(async (repo) => {
    const [sessions, options] = await Promise.all([listSessions(repo), getFormOptions(repo)]);
    return { sessions, ...options };
  });
  if (!res.ok) return <Notice error={res.message} />;
  return (
    <SessionManagerClient
      sessions={res.data.sessions}
      lop={res.data.lop}
      baiHoc={res.data.baiHoc}
      today={toVnDate(new Date())}
    />
  );
}
