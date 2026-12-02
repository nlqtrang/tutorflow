import { redirect } from "next/navigation";
import { auth, isTeacherEmail } from "@/auth";
import { AppError } from "@/lib/errors";

export interface Teacher {
  email: string;
  name: string;
}

export async function getTeacher(): Promise<Teacher | null> {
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
