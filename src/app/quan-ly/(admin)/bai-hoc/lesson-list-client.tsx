"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createLessonAction } from "@/app/quan-ly/actions";
import { btnPrimary, cardClass, EmptyState, inputClass, Notice, PageHeader } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { isInvalidYoutube, YoutubeField } from "@/components/admin/youtube-field";
import type { LessonRow } from "@/lib/admin/service";

export function LessonListClient({ lessons }: { lessons: LessonRow[] }) {
  const router = useRouter();
  const create = useAdminAction();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const invalid = isInvalidYoutube(url);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || invalid) return;
    create.run(() => createLessonAction({ tieu_de: title.trim(), youtube_url: url.trim() }), {
      refresh: false,
      onSuccess: (bai) => router.push(`/quan-ly/bai-hoc/${bai.ma_bai}`),
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Bài học & Bài tập" />

      <form onSubmit={submit} className={`${cardClass} space-y-3`}>
        <h2 className="font-semibold">Tạo bài học</h2>
        <div className="space-y-2">
          <label htmlFor="lesson-title" className="block text-sm font-medium text-slate-700">
            Tiêu đề
          </label>
          <input
            id="lesson-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Phương trình bậc hai"
            className={inputClass}
          />
        </div>
        <YoutubeField id="lesson-youtube" value={url} onChange={setUrl} />
        <button
          type="submit"
          disabled={create.pending || !title.trim() || invalid}
          className={`${btnPrimary} w-full sm:w-auto`}
        >
          {create.pending ? "Đang tạo…" : "Tạo bài học"}
        </button>
        <Notice error={create.error} />
      </form>

      {lessons.length === 0 ? (
        <EmptyState>Chưa có bài học nào. Tạo bài học đầu tiên ở trên.</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {lessons.map((l) => (
            <li key={l.ma_bai}>
              <Link href={`/quan-ly/bai-hoc/${l.ma_bai}`} className={`${cardClass} block hover:bg-slate-50`}>
                <span className="block text-lg font-semibold">{l.tieu_de}</span>
                <span className="block text-sm text-slate-500">
                  {l.so_bai_tap} bài tập · {l.so_buoi} buổi học
                </span>
                <span className={`text-sm ${l.youtube_url ? "text-green-700" : "text-slate-400"}`}>
                  {l.youtube_url ? "▶ Có video" : "Chưa có video"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
