import { ErrorScreen } from "@/components/error-screen";
import { AppError } from "@/lib/errors";
import { getRepo } from "@/lib/repo";
import { getSessionView, type SessionView } from "@/lib/student/service";
import { SessionShell } from "./session-shell";

export const dynamic = "force-dynamic";

export default async function SessionPage({ params }: { params: Promise<{ maBuoi: string }> }) {
  const { maBuoi } = await params;
  let view: SessionView;
  try {
    view = await getSessionView(getRepo(), maBuoi);
  } catch (e) {
    if (e instanceof AppError) return <ErrorScreen message={e.message} />;
    console.error(e);
    return <ErrorScreen message="Hệ thống đang bận, vui lòng tải lại trang sau ít phút." />;
  }
  return <SessionShell view={view} />;
}
