"use client";

import { useState } from "react";
import { formatVnDate } from "@/lib/domain/time";
import { keys, readJson, removeKey, type StoredCheckIn } from "@/lib/client/storage";
import type { SessionView } from "@/lib/student/service";
import { LessonView } from "./lesson-view";
import { NamePicker } from "./name-picker";

export default function SessionClient({ view }: { view: SessionView }) {
  const checkInKey = keys.checkIn(view.buoi.ma_buoi);
  const [checkIn, setCheckIn] = useState<StoredCheckIn | null>(() => readJson<StoredCheckIn>(checkInKey));

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 py-6">
      <header className="mb-6">
        <p className="text-sm text-slate-500">
          {view.lop.ten_lop} · {formatVnDate(view.buoi.ngay)}
        </p>
        <h1 className="text-2xl font-bold">{view.baiHoc.tieu_de}</h1>
      </header>
      {checkIn ? (
        <LessonView
          view={view}
          checkIn={checkIn}
          onSwitch={() => {
            removeKey(checkInKey);
            setCheckIn(null);
          }}
        />
      ) : (
        <NamePicker view={view} onDone={setCheckIn} />
      )}
    </main>
  );
}
