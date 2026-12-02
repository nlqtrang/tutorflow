"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { XEM_DAP_AN_LABEL } from "@/lib/domain/labels";
import { youtubeEmbedUrl } from "@/lib/domain/youtube";
import { apiFetch } from "@/lib/client/api";
import type { StoredCheckIn } from "@/lib/client/storage";
import type { ExerciseStatus, SessionView } from "@/lib/student/service";

function statusText(s: ExerciseStatus | undefined): string {
  if (!s || s.da_lam === 0) return "Chưa làm";
  const diem = s.diem_gan_nhat !== null ? `${s.diem_gan_nhat}đ` : "Đã làm";
  if (s.con_lai === 0) return `${diem} · hết lượt`;
  return s.con_lai === null ? diem : `${diem} · còn ${s.con_lai} lượt`;
}

export function LessonView({
  view,
  checkIn,
  onSwitch,
}: {
  view: SessionView;
  checkIn: StoredCheckIn;
  onSwitch: () => void;
}) {
  const [status, setStatus] = useState<Record<string, ExerciseStatus>>({});
  const maBuoi = view.buoi.ma_buoi;

  useEffect(() => {
    let alive = true;
    apiFetch<Record<string, ExerciseStatus>>(
      `/api/buoi/${encodeURIComponent(maBuoi)}/trang-thai?ma_hs=${encodeURIComponent(checkIn.ma_hs)}`,
    )
      .then((s) => {
        if (alive) setStatus(s);
      })
      .catch(() => {
        /* trạng thái chỉ để tham khảo */
      });
    return () => {
      alive = false;
    };
  }, [maBuoi, checkIn.ma_hs]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-green-50 px-4 py-3 text-green-800">
        <span>
          ✅ <strong>{checkIn.ho_ten}</strong> đã điểm danh lúc {checkIn.thoi_gian.slice(11, 16)}
        </span>
        <button type="button" onClick={onSwitch} className="shrink-0 text-sm underline">
          Đổi tên
        </button>
      </div>

      {view.youtubeId ? (
        <iframe
          src={youtubeEmbedUrl(view.youtubeId)}
          title={view.baiHoc.tieu_de}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="aspect-video w-full rounded-2xl bg-black"
        />
      ) : (
        <p className="rounded-2xl bg-amber-50 p-4 text-amber-800">Video chưa có hoặc link video không hợp lệ.</p>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Bài tập</h2>
        {view.baiTap.length === 0 && <p className="text-slate-500">Buổi này chưa có bài tập.</p>}
        {view.baiTap.map((t) => (
          <Link
            key={t.ma_bt}
            href={`/b/${maBuoi}/bai-tap/${t.ma_bt}`}
            className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm hover:bg-slate-50"
          >
            <span>
              <span className="block font-semibold">{t.tieu_de}</span>
              <span className="text-sm text-slate-500">
                {t.so_cau} câu · {XEM_DAP_AN_LABEL[t.xem_dap_an]}
              </span>
            </span>
            <span className="shrink-0 text-sm text-slate-600">{statusText(status[t.ma_bt])}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
