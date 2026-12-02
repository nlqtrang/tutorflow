"use client";

import dynamic from "next/dynamic";
import type { SessionView } from "@/lib/student/service";

const SessionClient = dynamic(() => import("./session-client"), {
  ssr: false,
  loading: () => <p className="p-6 text-center text-slate-500">Đang tải…</p>,
});

export function SessionShell({ view }: { view: SessionView }) {
  return <SessionClient view={view} />;
}
