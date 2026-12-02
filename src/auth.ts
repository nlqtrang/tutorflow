import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

/** Local chưa có Google OAuth -> cho phép "Đăng nhập dev". Không bao giờ bật ở production. */
export const devLoginEnabled = process.env.NODE_ENV !== "production" && !process.env.AUTH_GOOGLE_ID;

export const DEV_TEACHER = { id: "dev", email: "giaovien@demo.local", name: "Giáo viên demo" };

function allowedEmails(): string[] {
  return (process.env.TEACHER_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isTeacherEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  if (devLoginEnabled && email === DEV_TEACHER.email) return true;
  return allowedEmails().includes(email.toLowerCase());
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET ?? (devLoginEnabled ? "tutorflow-dev-only-secret" : undefined),
  trustHost: true,
  providers: devLoginEnabled
    ? [Credentials({ id: "dev", name: "Đăng nhập dev", credentials: {}, authorize: async () => DEV_TEACHER })]
    : [Google],
  pages: { signIn: "/quan-ly/dang-nhap", error: "/quan-ly/dang-nhap" },
  callbacks: {
    signIn: ({ user }) => isTeacherEmail(user.email),
  },
});
