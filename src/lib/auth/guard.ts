import { redirect } from "next/navigation";
import { auth, isTeacherEmail, teacherAuthEnabled } from "@/auth";
import { AppError } from "@/lib/errors";

export interface Teacher {
  email: string;
  name: string;
}

/** Dùng khi tắt đăng nhập: mọi người truy cập đều được coi là giáo viên. */
const OPEN_ACCESS_TEACHER: Teacher = { email: "", name: "Giáo viên" };

export async function getTeacher(): Promise<Teacher | null> {
  if (!teacherAuthEnabled) return OPEN_ACCESS_TEACHER;
  const session = await auth();
  const email = session?.user?.email ?? null;
  if (!email || !isTeacherEmail(email)) return null;
  return { email, name: session?.user?.name ?? email };
}

export async function requireTeacherPage(): Promise<Teacher> {
  const t = await getTeacher();
  if (!t) redirect("/quan-ly/dang-nhap");
  return t;
}

export async function requireTeacherAction(): Promise<Teacher> {
  const t = await getTeacher();
  if (!t) throw new AppError(401, "Phiên đăng nhập đã hết, hãy đăng nhập lại.");
  return t;
}
