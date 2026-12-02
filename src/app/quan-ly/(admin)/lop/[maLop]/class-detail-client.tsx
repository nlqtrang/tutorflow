"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addStudentsAction,
  deleteClassAction,
  deleteStudentAction,
  renameClassAction,
  renameStudentAction,
} from "@/app/quan-ly/actions";
import { btnDanger, btnPrimary, btnSecondary, btnSmall, cardClass, inputClass, Notice } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import type { StudentRow } from "@/lib/admin/service";
import type { Lop } from "@/lib/domain/types";

export function ClassDetailClient({ lop, hocSinh }: { lop: Lop; hocSinh: StudentRow[] }) {
  const router = useRouter();
  const header = useAdminAction();
  const add = useAdminAction();
  const rows = useAdminAction();
  const [renaming, setRenaming] = useState(false);
  const [className, setClassName] = useState(lop.ten_lop);
  const [pasted, setPasted] = useState("");
  const [editing, setEditing] = useState<{ ma_hs: string; ho_ten: string } | null>(null);

  const names = pasted.split("\n").filter((n) => n.trim() !== "");

  function saveClassName() {
    const ten_lop = className.trim();
    if (!ten_lop) return;
    header.run(() => renameClassAction({ ma_lop: lop.ma_lop, ten_lop }), {
      success: "Đã đổi tên lớp.",
      onSuccess: () => setRenaming(false),
    });
  }

  function deleteClass() {
    if (!window.confirm(`Xoá lớp ${lop.ten_lop}?`)) return;
    header.run(() => deleteClassAction(lop.ma_lop), {
      refresh: false,
      onSuccess: () => router.push("/quan-ly/lop"),
    });
  }

  function addStudents(e: React.FormEvent) {
    e.preventDefault();
    if (names.length === 0) return;
    add.run(() => addStudentsAction({ ma_lop: lop.ma_lop, names }), {
      success: (n) => `Đã thêm ${n} học sinh.`,
      onSuccess: () => setPasted(""),
    });
  }

  function saveStudent() {
    if (!editing) return;
    const ho_ten = editing.ho_ten.trim();
    if (!ho_ten) return;
    rows.run(() => renameStudentAction({ ma_hs: editing.ma_hs, ho_ten }), {
      success: "Đã sửa tên học sinh.",
      onSuccess: () => setEditing(null),
    });
  }

  function deleteStudent(s: StudentRow) {
    if (!window.confirm(`Xoá học sinh ${s.ho_ten}? Dữ liệu điểm danh và kết quả cũ vẫn được giữ.`)) return;
    rows.run(() => deleteStudentAction(s.ma_hs), { success: `Đã xoá ${s.ho_ten}.` });
  }

  return (
    <div className="space-y-4">
      {/* Đầu trang: tên lớp sửa tại chỗ */}
      <div className="space-y-2">
        <Link href="/quan-ly/lop" className="inline-block text-sm text-blue-700 underline">
          ← Tất cả lớp
        </Link>
        {renaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveClassName();
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              autoFocus
              aria-label="Tên lớp"
              value={className}
              maxLength={100}
              onChange={(e) => setClassName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setRenaming(false);
              }}
              className={inputClass}
            />
            <div className="flex shrink-0 gap-2">
              <button type="submit" disabled={header.pending || !className.trim()} className={btnPrimary}>
                {header.pending ? "Đang lưu…" : "Lưu"}
              </button>
              <button type="button" className={btnSecondary} onClick={() => setRenaming(false)}>
                Huỷ
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="min-w-0 break-words text-2xl font-bold">{lop.ten_lop}</h1>
            <div className="flex gap-2">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  setClassName(lop.ten_lop);
                  setRenaming(true);
                }}
              >
                Đổi tên
              </button>
              <button type="button" className={btnDanger} disabled={header.pending} onClick={deleteClass}>
                Xoá lớp
              </button>
            </div>
          </div>
        )}
        <Notice error={header.error} success={header.success} />
      </div>

      {/* Dán danh sách học sinh */}
      <form onSubmit={addStudents} className={`${cardClass} space-y-3`}>
        <label htmlFor="paste-students" className="block font-semibold">
          Dán danh sách học sinh
        </label>
        <textarea
          id="paste-students"
          rows={5}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder={"Mỗi dòng một tên\nNguyễn Văn An\nTrần Thị Bình"}
          className={inputClass}
        />
        <button type="submit" disabled={add.pending || names.length === 0} className={`${btnPrimary} w-full sm:w-auto`}>
          {add.pending ? "Đang thêm…" : `Thêm ${names.length} học sinh`}
        </button>
        <Notice error={add.error} success={add.success} />
      </form>

      {/* Bảng học sinh */}
      <section className={`${cardClass} space-y-3`}>
        <h2 className="text-lg font-semibold">Học sinh ({hocSinh.length})</h2>
        <Notice error={rows.error} success={rows.success} />
        {hocSinh.length === 0 ? (
          <p className="text-slate-500">Lớp chưa có học sinh. Dán danh sách ở trên để thêm.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[480px] text-left">
              <thead className="text-sm text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="py-2 pr-2 font-medium">STT</th>
                  <th className="py-2 pr-2 font-medium">Họ tên</th>
                  <th className="py-2 pr-2 text-center font-medium">Đã điểm danh</th>
                  <th className="py-2 pr-2 text-center font-medium">Bài đã nộp</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {hocSinh.map((s, i) => (
                  <tr key={s.ma_hs} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-2 text-slate-500">{i + 1}</td>
                    <td className="py-2 pr-2">
                      {editing?.ma_hs === s.ma_hs ? (
                        <div className="flex items-center gap-2">
                          <input
                            autoFocus
                            aria-label={`Sửa tên ${s.ho_ten}`}
                            value={editing.ho_ten}
                            maxLength={100}
                            onChange={(e) => setEditing({ ma_hs: s.ma_hs, ho_ten: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                saveStudent();
                              }
                              if (e.key === "Escape") setEditing(null);
                            }}
                            className="w-full min-w-0 rounded-lg border border-slate-300 px-2 py-1"
                          />
                          <button type="button" className={btnSmall} disabled={rows.pending} onClick={saveStudent}>
                            Lưu
                          </button>
                          <button type="button" className={btnSmall} onClick={() => setEditing(null)}>
                            Huỷ
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          title="Bấm để sửa tên"
                          className="text-left hover:underline"
                          onClick={() => setEditing({ ma_hs: s.ma_hs, ho_ten: s.ho_ten })}
                        >
                          {s.ho_ten}
                        </button>
                      )}
                    </td>
                    <td className="py-2 pr-2 text-center">{s.so_diem_danh}</td>
                    <td className="py-2 pr-2 text-center">{s.so_bai_nop}</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        aria-label={`Xoá học sinh ${s.ho_ten}`}
                        disabled={rows.pending}
                        onClick={() => deleteStudent(s)}
                        className="rounded-xl px-3 py-2 text-sm text-red-700 ring-1 ring-red-200 active:bg-red-50 disabled:opacity-40"
                      >
                        Xoá
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
