"use server";

import { revalidatePath } from "next/cache";
import { signIn, signOut } from "@/auth";
import * as reports from "@/lib/admin/reports";
import * as svc from "@/lib/admin/service";
import { type ActionResult, runAction } from "@/lib/admin/result";
import * as s from "@/lib/admin/schemas";
import { requireTeacherAction } from "@/lib/auth/guard";
import { getRepo } from "@/lib/repo";

/** Kiểm tra quyền + chạy + làm mới toàn bộ trang quản lý & trang học sinh. */
function guarded<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  return runAction(async () => {
    await requireTeacherAction();
    const out = await fn();
    revalidatePath("/", "layout");
    return out;
  });
}

// Đăng nhập / đăng xuất (dùng làm form action)
export async function devSignInAction() {
  await signIn("dev", { redirectTo: "/quan-ly" });
}
export async function googleSignInAction() {
  await signIn("google", { redirectTo: "/quan-ly" });
}
export async function signOutAction() {
  await signOut({ redirectTo: "/quan-ly/dang-nhap" });
}

// Lớp
export async function createClassAction(input: { ten_lop: string }) {
  return guarded(async () => svc.createClass(getRepo(), s.createClassSchema.parse(input).ten_lop));
}
export async function renameClassAction(input: { ma_lop: string; ten_lop: string }) {
  return guarded(async () => {
    const v = s.renameClassSchema.parse(input);
    await svc.renameClass(getRepo(), v.ma_lop, v.ten_lop);
    return null;
  });
}
export async function deleteClassAction(ma_lop: string) {
  return guarded(async () => {
    await svc.deleteClass(getRepo(), s.idSchema.parse(ma_lop));
    return null;
  });
}

// Học sinh
export async function addStudentsAction(input: { ma_lop: string; names: string[] }) {
  return guarded(async () => {
    const v = s.addStudentsSchema.parse(input);
    return svc.addStudents(getRepo(), v.ma_lop, v.names);
  });
}
export async function renameStudentAction(input: { ma_hs: string; ho_ten: string }) {
  return guarded(async () => {
    const v = s.renameStudentSchema.parse(input);
    await svc.renameStudent(getRepo(), v.ma_hs, v.ho_ten);
    return null;
  });
}
export async function deleteStudentAction(ma_hs: string) {
  return guarded(async () => {
    await svc.deleteStudent(getRepo(), s.idSchema.parse(ma_hs));
    return null;
  });
}

// Bài học
export async function createLessonAction(input: { tieu_de: string; youtube_url: string }) {
  return guarded(async () => svc.createLesson(getRepo(), s.lessonSchema.parse(input)));
}
export async function updateLessonAction(input: { ma_bai: string; tieu_de: string; youtube_url: string }) {
  return guarded(async () => {
    await svc.updateLesson(getRepo(), s.updateLessonSchema.parse(input));
    return null;
  });
}
export async function deleteLessonAction(ma_bai: string) {
  return guarded(async () => {
    await svc.deleteLesson(getRepo(), s.idSchema.parse(ma_bai));
    return null;
  });
}

// Bài tập
export async function createExerciseAction(input: { ma_bai: string; tieu_de: string }) {
  return guarded(async () => {
    const v = s.createExerciseSchema.parse(input);
    return svc.createExercise(getRepo(), v.ma_bai, v.tieu_de);
  });
}
export async function saveExerciseAction(input: s.SaveExerciseInput) {
  return guarded(async () => {
    await svc.saveExercise(getRepo(), s.saveExerciseSchema.parse(input));
    return null;
  });
}
export async function deleteExerciseAction(ma_bt: string) {
  return guarded(async () => svc.deleteExercise(getRepo(), s.idSchema.parse(ma_bt)));
}

// Buổi học
export async function createSessionAction(input: { ma_lop: string; ma_bai: string; ngay: string }) {
  return guarded(async () => svc.createSession(getRepo(), s.createSessionSchema.parse(input)));
}
export async function deleteSessionAction(ma_buoi: string) {
  return guarded(async () => {
    await svc.deleteSession(getRepo(), s.idSchema.parse(ma_buoi));
    return null;
  });
}

// Điểm danh (giáo viên tick / bỏ tick)
export async function setAttendanceAction(input: { ma_buoi: string; ma_hs: string; co_mat: boolean }) {
  return guarded(async () => {
    await reports.setAttendance(getRepo(), s.setAttendanceSchema.parse(input), new Date());
    return null;
  });
}
