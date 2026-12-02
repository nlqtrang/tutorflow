"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createExerciseAction, deleteLessonAction, updateLessonAction } from "@/app/quan-ly/actions";
import { btnDanger, btnPrimary, cardClass, inputClass, Notice, PageHeader } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { isInvalidYoutube, YoutubeField } from "@/components/admin/youtube-field";
import type { ExerciseRow } from "@/lib/admin/service";
import { XEM_DAP_AN_LABEL } from "@/lib/domain/labels";
import type { BaiHoc } from "@/lib/domain/types";

export function LessonDetailClient({ baiHoc, baiTap }: { baiHoc: BaiHoc; baiTap: ExerciseRow[] }) {
  const router = useRouter();
  const edit = useAdminAction();
  const remove = useAdminAction();
  const addEx = useAdminAction();
  const [title, setTitle] = useState(baiHoc.tieu_de);
  const [url, setUrl] = useState(baiHoc.youtube_url);
  const [exTitle, setExTitle] = useState("");
  const invalid = isInvalidYoutube(url);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || invalid) return;
    edit.run(
      () => updateLessonAction({ ma_bai: baiHoc.ma_bai, tieu_de: title.trim(), youtube_url: url.trim() }),
      { success: "Đã lưu bài học." },
    );
  }

  function deleteLesson() {
    if (!window.confirm(`Xoá bài học "${baiHoc.tieu_de}"?`)) return;
    remove.run(() => deleteLessonAction(baiHoc.ma_bai), {
      refresh: false,
      onSuccess: () => router.push("/quan-ly/bai-hoc"),
    });
  }

  function addExercise(e: React.FormEvent) {
    e.preventDefault();
    const tieu_de = exTitle.trim();
    if (!tieu_de) return;
    addEx.run(() => createExerciseAction({ ma_bai: baiHoc.ma_bai, tieu_de }), {
      refresh: false,
      onSuccess: (bt) => router.push(`/quan-ly/bai-tap/${bt.ma_bt}`),
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader title={baiHoc.tieu_de} back={{ href: "/quan-ly/bai-hoc", label: "Tất cả bài học" }}>
        <button type="button" className={btnDanger} disabled={remove.pending} onClick={deleteLesson}>
          {remove.pending ? "Đang xoá…" : "Xoá bài học"}
        </button>
      </PageHeader>
      <Notice error={remove.error} />

      <form onSubmit={save} className={`${cardClass} space-y-3`}>
        <h2 className="font-semibold">Thông tin bài học</h2>
        <div className="space-y-2">
          <label htmlFor="lesson-title" className="block text-sm font-medium text-slate-700">
            Tiêu đề
          </label>
          <input
            id="lesson-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </div>
        <YoutubeField id="lesson-youtube" value={url} onChange={setUrl} />
        <button type="submit" disabled={edit.pending || !title.trim() || invalid} className={`${btnPrimary} w-full sm:w-auto`}>
          {edit.pending ? "Đang lưu…" : "Lưu"}
        </button>
        <Notice error={edit.error} success={edit.success} />
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Bài tập ({baiTap.length})</h2>
        {baiTap.length === 0 && <p className="text-slate-500">Bài học chưa có bài tập.</p>}
        <ul className="space-y-3">
          {baiTap.map((t) => (
            <li key={t.ma_bt}>
              <Link href={`/quan-ly/bai-tap/${t.ma_bt}`} className={`${cardClass} block hover:bg-slate-50`}>
                <span className="block font-semibold">{t.tieu_de}</span>
                <span className="text-sm text-slate-500">
                  {t.so_cau} câu · {XEM_DAP_AN_LABEL[t.xem_dap_an]} ·{" "}
                  {t.so_lan_toi_da > 0 ? `Số lần: ${t.so_lan_toi_da}` : "Không giới hạn"} · {t.so_bai_nop} lượt nộp
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <form onSubmit={addExercise} className={`${cardClass} space-y-3`}>
          <label htmlFor="new-exercise" className="block font-semibold">
            Thêm bài tập
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="new-exercise"
              value={exTitle}
              maxLength={200}
              onChange={(e) => setExTitle(e.target.value)}
              placeholder="Ví dụ: Luyện tập nhanh"
              className={inputClass}
            />
            <button type="submit" disabled={addEx.pending || !exTitle.trim()} className={`${btnPrimary} shrink-0`}>
              {addEx.pending ? "Đang thêm…" : "Thêm"}
            </button>
          </div>
          <Notice error={addEx.error} />
        </form>
      </section>
    </div>
  );
}
