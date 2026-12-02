# TutorFlow — Kế hoạch 2: Quản lý nội dung cho giáo viên

> **For agentic workers:** Use superpowers:subagent-driven-development to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Giáo viên đăng nhập `/quan-ly` và làm mọi việc soạn nội dung trên web: Lớp & Học sinh, Bài học, Soạn bài tập, Buổi học (link + QR) — không cần mở Google Sheet.

**Architecture:** Mở rộng `Repo` với `appendMany / updateWhere / removeWhere / replaceWhere` (Fake + Sheets). Nghiệp vụ quản lý trong `src/lib/admin/service.ts` (thuần trên `Repo`), input kiểm tra bằng zod, gọi qua **Server Actions** trả `{ ok, data } | { ok, error }`. Đăng nhập bằng Auth.js v5 (Google); khi chạy local chưa có OAuth thì có nút **Đăng nhập dev**. Bảo vệ ở layout `(admin)` + mọi server action.

**Tech Stack:** như Kế hoạch 1 + `next-auth@5.0.0-beta.32`, `qrcode@1.5.4` (+ `@types/qrcode@1.5.6`), `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`, `@dnd-kit/utilities`.

**Spec:** `docs/superpowers/specs/2026-12-02-tutorflow-mvp-design.md` §7, §9, §11.

---

## Quy ước cho người triển khai

- **Không viết test** (yêu cầu của người dùng: ưu tiên tốc độ). Kiểm tra bằng `npm run typecheck && npm run lint && npm run build` và chạy thử ở chế độ demo.
- Code cho phần lõi (repo, auth, service, actions) được cho đầy đủ bên dưới — viết đúng như vậy. Phần **giao diện** được mô tả bằng yêu cầu cụ thể; người triển khai tự viết component theo phong cách của Kế hoạch 1 (Tailwind, `rounded-2xl`, nút lớn, tiếng Việt, chạy tốt ở 375px).
- Next 16 có thay đổi so với kiến thức cũ: khi không chắc API (server actions, `redirect`, `revalidatePath`, `useActionState`…), đọc `node_modules/next/dist/docs/`.
- Mỗi commit kết thúc bằng `-m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"`.
- Không dùng `middleware.ts`/`proxy.ts`.

## Ghi chú lệch so với spec (cố ý)

- **Trang Tổng quan, Điểm danh, Kết quả, xuất CSV, màn hướng dẫn cài đặt → Kế hoạch 3.** Ở Kế hoạch 2, `/quan-ly` chuyển hướng tới `/quan-ly/buoi-hoc`.
- **Xoá có ràng buộc thay vì xoá dây chuyền**: không xoá được Lớp còn học sinh/buổi học, không xoá được Bài học còn bài tập/buổi học (báo rõ cần xoá gì trước). Xoá Bài tập thì xoá luôn câu hỏi của nó. Dữ liệu `Điểm danh` / `Kết quả` không bao giờ bị xoá.
- **Link buổi học** lấy `window.location.origin` ở client (không cần `NEXT_PUBLIC_BASE_URL`).
- `replaceWhere` trên Sheets dùng 1 `batchUpdate` (xoá dòng + `appendCells`) → lưu bài tập là một thao tác.

## Cấu trúc file

```
src/lib/repo/repo.ts               (sửa) thêm appendMany/updateWhere/removeWhere/replaceWhere
src/lib/repo/fake-repo.ts          (sửa) cài đặt các hàm mới
src/lib/repo/sheets-repo.ts        (sửa) cài đặt các hàm mới
src/auth.ts                        Auth.js: Google hoặc dev, allowlist TEACHER_EMAILS
src/app/api/auth/[...nextauth]/route.ts
src/lib/auth/guard.ts              getTeacher / requireTeacherPage / requireTeacherAction
src/lib/admin/schemas.ts           zod cho mọi input quản lý
src/lib/admin/service.ts           nghiệp vụ quản lý
src/lib/admin/result.ts            ActionResult + runAction()
src/app/quan-ly/actions.ts         "use server" — toàn bộ server action
src/app/quan-ly/dang-nhap/page.tsx đăng nhập
src/app/quan-ly/(admin)/layout.tsx khung + điều hướng, chặn chưa đăng nhập
src/app/quan-ly/(admin)/page.tsx   redirect -> /quan-ly/buoi-hoc
src/app/quan-ly/(admin)/lop/page.tsx + lop-list-client.tsx
src/app/quan-ly/(admin)/lop/[maLop]/page.tsx + class-detail-client.tsx
src/app/quan-ly/(admin)/bai-hoc/page.tsx + lesson-list-client.tsx
src/app/quan-ly/(admin)/bai-hoc/[maBai]/page.tsx + lesson-detail-client.tsx
src/app/quan-ly/(admin)/bai-tap/[maBt]/page.tsx + exercise-editor.tsx
src/app/quan-ly/(admin)/buoi-hoc/page.tsx + session-manager-client.tsx + qr-code.tsx
src/components/admin/*             (tuỳ người triển khai) Button, Field, ConfirmButton, Notice…
.env.example, README.md            (sửa) thêm AUTH_*, TEACHER_EMAILS
```

---

## ĐỢT A — Lõi: repo, auth, service, actions, khung trang

### Task A1: Cài thư viện + biến môi trường

- [ ] **Step 1**

```bash
npm install next-auth@5.0.0-beta.32 qrcode@1.5.4 @dnd-kit/core@6.3.1 @dnd-kit/sortable@10.0.0 @dnd-kit/utilities
npm install -D @types/qrcode@1.5.6
```

- [ ] **Step 2: Thêm vào cuối `.env.example`**

```bash

# Đăng nhập giáo viên (Google OAuth). Bỏ trống khi chạy local -> hiện nút "Đăng nhập dev".
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
# Email giáo viên được phép, phân tách bằng dấu phẩy
TEACHER_EMAILS=
```

### Task A2: Mở rộng Repo

- [ ] **Step 1: Ghi đè `src/lib/repo/repo.ts`**

```ts
import type { RowTypes, TabKey } from "./schema";

export type RowMatch<K extends TabKey> = (row: RowTypes[K]) => boolean;

/** Nơi duy nhất biết về lưu trữ. */
export interface Repo {
  list<K extends TabKey>(tab: K): Promise<RowTypes[K][]>;
  append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void>;
  appendMany<K extends TabKey>(tab: K, rows: RowTypes[K][]): Promise<void>;
  /** Gộp `patch` vào mọi dòng khớp. Trả về số dòng đã sửa. */
  updateWhere<K extends TabKey>(tab: K, match: RowMatch<K>, patch: Partial<RowTypes[K]>): Promise<number>;
  /** Xoá mọi dòng khớp. Trả về số dòng đã xoá. */
  removeWhere<K extends TabKey>(tab: K, match: RowMatch<K>): Promise<number>;
  /** Xoá mọi dòng khớp rồi thêm `rows` (một thao tác). */
  replaceWhere<K extends TabKey>(tab: K, match: RowMatch<K>, rows: RowTypes[K][]): Promise<void>;
}
```

- [ ] **Step 2: Thêm vào class `FakeRepo` trong `src/lib/repo/fake-repo.ts`** (giữ nguyên phần cũ; import `RowMatch` từ `./repo`)

```ts
  async appendMany<K extends TabKey>(tab: K, rows: RowTypes[K][]): Promise<void> {
    for (const row of rows) await this.append(tab, row);
  }

  async updateWhere<K extends TabKey>(tab: K, match: RowMatch<K>, patch: Partial<RowTypes[K]>): Promise<number> {
    const rows = this.data[tab] as RowTypes[K][];
    let n = 0;
    rows.forEach((row, i) => {
      if (match(row)) {
        rows[i] = { ...row, ...structuredClone(patch) };
        n++;
      }
    });
    return n;
  }

  async removeWhere<K extends TabKey>(tab: K, match: RowMatch<K>): Promise<number> {
    const rows = this.data[tab] as RowTypes[K][];
    const keep = rows.filter((r) => !match(r));
    const removed = rows.length - keep.length;
    (this.data[tab] as RowTypes[K][]) = keep;
    return removed;
  }

  async replaceWhere<K extends TabKey>(tab: K, match: RowMatch<K>, rows: RowTypes[K][]): Promise<void> {
    await this.removeWhere(tab, match);
    await this.appendMany(tab, rows);
  }
```

(Nếu TypeScript không cho gán `(this.data[tab] as RowTypes[K][]) = keep`, dùng `rows.splice(0, rows.length, ...keep)`.)

- [ ] **Step 3: Thêm vào class `SheetsRepo` trong `src/lib/repo/sheets-repo.ts`**

Thêm import `type RowMatch` từ `./repo`, `type FieldKind` từ `./schema`, và các thành viên sau vào class:

```ts
  private readonly SHEET_IDS_TTL_MS = 10 * 60_000;

  /** Map tên tab -> sheetId số (cần cho batchUpdate). */
  private async sheetIdOf(tab: TabKey): Promise<number> {
    const ids = await this.cache.get("sheetIds", this.SHEET_IDS_TTL_MS, async () => {
      const meta = await withRetry(() =>
        this.api.spreadsheets.get({ spreadsheetId: this.sheetId, fields: "sheets.properties(sheetId,title)" }),
      );
      const map = new Map<string, number>();
      for (const s of meta.data.sheets ?? []) {
        if (s.properties?.title != null && s.properties.sheetId != null) map.set(s.properties.title, s.properties.sheetId);
      }
      return map;
    });
    const id = ids.get(TABS[tab].name);
    if (id === undefined) throw new Error(`Không tìm thấy tab "${TABS[tab].name}". Hãy chạy: npm run seed`);
    return id;
  }

  /** Đọc mới (bỏ qua cache) và tìm các dòng khớp. index = chỉ số 0-based trên Sheet (dòng header = 0). */
  private async findMatches<K extends TabKey>(
    tab: K,
    match: RowMatch<K>,
  ): Promise<{ headers: string[]; hits: { index: number; row: RowTypes[K]; raw: unknown[] }[] }> {
    const values = await this.readValues(tab);
    if (values.length === 0) throw new Error(`Tab "${TABS[tab].name}" chưa có dòng tiêu đề. Hãy chạy: npm run seed`);
    const headers = values[0].map((h) => String(h ?? "").trim());
    this.headerCache.set(tab, headers);
    const hits: { index: number; row: RowTypes[K]; raw: unknown[] }[] = [];
    for (let i = 1; i < values.length; i++) {
      const raw = values[i] ?? [];
      const rec: Record<string, string> = {};
      let empty = true;
      headers.forEach((h, j) => {
        const v = String(raw[j] ?? "").trim();
        if (v !== "") empty = false;
        if (h) rec[h] = v;
      });
      if (empty) continue;
      const row = decodeRow(tab, rec);
      if (match(row)) hits.push({ index: i, row, raw });
    }
    return { headers, hits };
  }

  async appendMany<K extends TabKey>(tab: K, rows: RowTypes[K][]): Promise<void> {
    if (rows.length === 0) return;
    const headers = await this.headers(tab);
    await withRetry(() =>
      this.api.spreadsheets.values.append({
        spreadsheetId: this.sheetId,
        range: `${this.range(tab)}!A1`,
        valueInputOption: "RAW",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: rows.map((r) => encodeRow(tab, r, headers)) },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
  }

  async updateWhere<K extends TabKey>(tab: K, match: RowMatch<K>, patch: Partial<RowTypes[K]>): Promise<number> {
    const { headers, hits } = await this.findMatches(tab, match);
    if (hits.length === 0) return 0;
    const fields = TABS[tab].fields as Record<string, FieldKind>;
    const data = hits.map(({ index, row, raw }) => {
      const encoded = encodeRow(tab, { ...row, ...patch }, headers);
      // Giữ nguyên ô của các cột lạ do giáo viên tự thêm
      const values = headers.map((h, j) => (fields[h] ? encoded[j] : String(raw[j] ?? "")));
      return { range: `${this.range(tab)}!A${index + 1}`, values: [values] };
    });
    await withRetry(() =>
      this.api.spreadsheets.values.batchUpdate({
        spreadsheetId: this.sheetId,
        requestBody: { valueInputOption: "RAW", data },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
    return hits.length;
  }

  private deleteRequests(sheetId: number, indexes: number[]): sheets_v4.Schema$Request[] {
    return [...indexes]
      .sort((a, b) => b - a)
      .map((i) => ({ deleteDimension: { range: { sheetId, dimension: "ROWS", startIndex: i, endIndex: i + 1 } } }));
  }

  async removeWhere<K extends TabKey>(tab: K, match: RowMatch<K>): Promise<number> {
    const { hits } = await this.findMatches(tab, match);
    if (hits.length === 0) return 0;
    const sheetId = await this.sheetIdOf(tab);
    await withRetry(() =>
      this.api.spreadsheets.batchUpdate({
        spreadsheetId: this.sheetId,
        requestBody: { requests: this.deleteRequests(sheetId, hits.map((h) => h.index)) },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
    return hits.length;
  }

  async replaceWhere<K extends TabKey>(tab: K, match: RowMatch<K>, rows: RowTypes[K][]): Promise<void> {
    const { headers, hits } = await this.findMatches(tab, match);
    if (hits.length === 0 && rows.length === 0) return;
    const sheetId = await this.sheetIdOf(tab);
    const requests: sheets_v4.Schema$Request[] = this.deleteRequests(sheetId, hits.map((h) => h.index));
    if (rows.length > 0) {
      requests.push({
        appendCells: {
          sheetId,
          fields: "userEnteredValue",
          rows: rows.map((r) => ({
            values: encodeRow(tab, r, headers).map((v) => ({ userEnteredValue: { stringValue: v } })),
          })),
        },
      });
    }
    await withRetry(() =>
      this.api.spreadsheets.batchUpdate({ spreadsheetId: this.sheetId, requestBody: { requests } }),
    );
    this.cache.invalidate(`values:${tab}`);
  }
```

- [ ] **Step 4:** `npm run typecheck` → không lỗi. Commit `feat: extend Repo with bulk append, update, remove and replace`.

### Task A3: Auth.js + guard

- [ ] **Step 1: `src/auth.ts`**

```ts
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
```

- [ ] **Step 2: `src/app/api/auth/[...nextauth]/route.ts`**

```ts
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
```

- [ ] **Step 3: `src/lib/auth/guard.ts`**

```ts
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
```

- [ ] **Step 4:** typecheck. Commit `feat: teacher sign-in with Google (dev login locally) and guards`.

### Task A4: Service quản lý + schema + action helper

- [ ] **Step 1: `src/lib/admin/result.ts`**

```ts
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

/** Server action không ném lỗi ra client (Next che thông điệp ở production) — trả về { ok, error }. */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
    console.error(e);
    return { ok: false, error: "Hệ thống đang bận, vui lòng thử lại sau ít phút." };
  }
}
```

- [ ] **Step 2: `src/lib/admin/schemas.ts`**

```ts
import { z } from "zod";

const id = z.string().trim().min(1).max(64);
const text = (label: string, max = 200) =>
  z.string().trim().min(1, `${label} không được để trống.`).max(max, `${label} quá dài.`);

export const classNameSchema = text("Tên lớp", 100);
export const createClassSchema = z.object({ ten_lop: classNameSchema });
export const renameClassSchema = z.object({ ma_lop: id, ten_lop: classNameSchema });
export const idSchema = id;

export const addStudentsSchema = z.object({
  ma_lop: id,
  names: z.array(z.string()).max(200, "Mỗi lần thêm tối đa 200 học sinh."),
});
export const renameStudentSchema = z.object({ ma_hs: id, ho_ten: text("Họ tên", 100) });

export const lessonSchema = z.object({
  tieu_de: text("Tiêu đề", 200),
  youtube_url: z.string().trim().max(500),
});
export const updateLessonSchema = lessonSchema.extend({ ma_bai: id });

export const createExerciseSchema = z.object({ ma_bai: id, tieu_de: text("Tên bài tập", 200) });

const optionText = z.string().trim().max(500);
export const questionInputSchema = z.object({
  noi_dung: text("Nội dung câu hỏi", 2000),
  A: optionText,
  B: optionText,
  C: optionText,
  D: optionText,
  dap_an: z.enum(["A", "B", "C", "D"]),
});
export const saveExerciseSchema = z.object({
  ma_bt: id,
  tieu_de: text("Tên bài tập", 200),
  xem_dap_an: z.enum(["khong", "sau_moi_cau", "sau_khi_nop"]),
  so_lan_toi_da: z.number().int().min(0).max(100),
  questions: z.array(questionInputSchema).max(200, "Tối đa 200 câu mỗi bài."),
});

export const createSessionSchema = z.object({
  ma_lop: id,
  ma_bai: id,
  ngay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ."),
});

export type SaveExerciseInput = z.infer<typeof saveExerciseSchema>;
export type QuestionInput = z.infer<typeof questionInputSchema>;
```

- [ ] **Step 3: `src/lib/admin/service.ts`**

```ts
import { newId } from "@/lib/domain/ids";
import type { BaiHoc, BaiTap, BuoiHoc, CauHoi, HocSinh, Lop, Option } from "@/lib/domain/types";
import { OPTIONS } from "@/lib/domain/types";
import { parseYoutubeId } from "@/lib/domain/youtube";
import { AppError } from "@/lib/errors";
import type { Repo } from "@/lib/repo/repo";
import type { SaveExerciseInput } from "./schemas";

const byVi = (a: string, b: string) => a.localeCompare(b, "vi");

function notFound(what: string): never {
  throw new AppError(404, `Không tìm thấy ${what}.`);
}

// ---------- Lớp ----------

export interface ClassRow extends Lop {
  so_hs: number;
  so_buoi: number;
}

export async function listClasses(repo: Repo): Promise<ClassRow[]> {
  const [lops, hs, buoi] = await Promise.all([repo.list("lop"), repo.list("hocSinh"), repo.list("buoiHoc")]);
  return lops
    .map((l) => ({
      ...l,
      so_hs: hs.filter((h) => h.ma_lop === l.ma_lop).length,
      so_buoi: buoi.filter((b) => b.ma_lop === l.ma_lop).length,
    }))
    .sort((a, b) => byVi(a.ten_lop, b.ten_lop));
}

export async function createClass(repo: Repo, ten_lop: string): Promise<Lop> {
  const lop: Lop = { ma_lop: newId(), ten_lop };
  await repo.append("lop", lop);
  return lop;
}

export async function renameClass(repo: Repo, ma_lop: string, ten_lop: string): Promise<void> {
  if ((await repo.updateWhere("lop", (l) => l.ma_lop === ma_lop, { ten_lop })) === 0) notFound("lớp");
}

export async function deleteClass(repo: Repo, ma_lop: string): Promise<void> {
  const [hs, buoi] = await Promise.all([repo.list("hocSinh"), repo.list("buoiHoc")]);
  const soHs = hs.filter((h) => h.ma_lop === ma_lop).length;
  const soBuoi = buoi.filter((b) => b.ma_lop === ma_lop).length;
  if (soHs > 0 || soBuoi > 0) {
    throw new AppError(409, `Lớp còn ${soHs} học sinh và ${soBuoi} buổi học. Hãy xoá chúng trước khi xoá lớp.`);
  }
  if ((await repo.removeWhere("lop", (l) => l.ma_lop === ma_lop)) === 0) notFound("lớp");
}

// ---------- Học sinh ----------

export interface StudentRow extends HocSinh {
  so_diem_danh: number;
  so_bai_nop: number;
}

export async function getClassDetail(repo: Repo, ma_lop: string): Promise<{ lop: Lop; hocSinh: StudentRow[] }> {
  const [lops, hs, dd, kq] = await Promise.all([
    repo.list("lop"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
    repo.list("ketQua"),
  ]);
  const lop = lops.find((l) => l.ma_lop === ma_lop) ?? notFound("lớp");
  const hocSinh = hs
    .filter((h) => h.ma_lop === ma_lop)
    .map((h) => ({
      ...h,
      so_diem_danh: new Set(dd.filter((d) => d.ma_hs === h.ma_hs).map((d) => d.ma_buoi)).size,
      so_bai_nop: kq.filter((k) => k.ma_hs === h.ma_hs).length,
    }))
    .sort((a, b) => byVi(a.ho_ten, b.ho_ten));
  return { lop, hocSinh };
}

/** Thêm nhiều học sinh; bỏ dòng trống. Trả về số học sinh đã thêm. */
export async function addStudents(repo: Repo, ma_lop: string, names: string[]): Promise<number> {
  const lops = await repo.list("lop");
  if (!lops.some((l) => l.ma_lop === ma_lop)) notFound("lớp");
  const rows: HocSinh[] = names
    .map((n) => n.replace(/\s+/g, " ").trim())
    .filter((n) => n.length > 0)
    .map((ho_ten) => ({ ma_hs: newId(), ma_lop, ho_ten }));
  if (rows.length === 0) throw new AppError(400, "Hãy nhập ít nhất một tên.");
  await repo.appendMany("hocSinh", rows);
  return rows.length;
}

export async function renameStudent(repo: Repo, ma_hs: string, ho_ten: string): Promise<void> {
  if ((await repo.updateWhere("hocSinh", (h) => h.ma_hs === ma_hs, { ho_ten })) === 0) notFound("học sinh");
}

export async function deleteStudent(repo: Repo, ma_hs: string): Promise<void> {
  if ((await repo.removeWhere("hocSinh", (h) => h.ma_hs === ma_hs)) === 0) notFound("học sinh");
}

// ---------- Bài học ----------

function normalizeYoutube(url: string): string {
  if (url === "") return "";
  const id = parseYoutubeId(url);
  if (!id) throw new AppError(400, "Link YouTube không hợp lệ.");
  return `https://www.youtube.com/watch?v=${id}`;
}

export interface LessonRow extends BaiHoc {
  so_bai_tap: number;
  so_buoi: number;
}

export async function listLessons(repo: Repo): Promise<LessonRow[]> {
  const [bai, bt, buoi] = await Promise.all([repo.list("baiHoc"), repo.list("baiTap"), repo.list("buoiHoc")]);
  return bai
    .map((b) => ({
      ...b,
      so_bai_tap: bt.filter((t) => t.ma_bai === b.ma_bai).length,
      so_buoi: buoi.filter((s) => s.ma_bai === b.ma_bai).length,
    }))
    .sort((a, b) => byVi(a.tieu_de, b.tieu_de));
}

export async function createLesson(repo: Repo, input: { tieu_de: string; youtube_url: string }): Promise<BaiHoc> {
  const bai: BaiHoc = { ma_bai: newId(), tieu_de: input.tieu_de, youtube_url: normalizeYoutube(input.youtube_url) };
  await repo.append("baiHoc", bai);
  return bai;
}

export async function updateLesson(
  repo: Repo,
  input: { ma_bai: string; tieu_de: string; youtube_url: string },
): Promise<void> {
  const patch = { tieu_de: input.tieu_de, youtube_url: normalizeYoutube(input.youtube_url) };
  if ((await repo.updateWhere("baiHoc", (b) => b.ma_bai === input.ma_bai, patch)) === 0) notFound("bài học");
}

export async function deleteLesson(repo: Repo, ma_bai: string): Promise<void> {
  const [bt, buoi] = await Promise.all([repo.list("baiTap"), repo.list("buoiHoc")]);
  const soBt = bt.filter((t) => t.ma_bai === ma_bai).length;
  const soBuoi = buoi.filter((b) => b.ma_bai === ma_bai).length;
  if (soBt > 0 || soBuoi > 0) {
    throw new AppError(409, `Bài học còn ${soBt} bài tập và ${soBuoi} buổi học. Hãy xoá chúng trước.`);
  }
  if ((await repo.removeWhere("baiHoc", (b) => b.ma_bai === ma_bai)) === 0) notFound("bài học");
}

export interface ExerciseRow extends BaiTap {
  so_cau: number;
  so_bai_nop: number;
}

export async function getLessonDetail(
  repo: Repo,
  ma_bai: string,
): Promise<{ baiHoc: BaiHoc; youtubeId: string | null; baiTap: ExerciseRow[] }> {
  const [bai, bt, ch, kq] = await Promise.all([
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("cauHoi"),
    repo.list("ketQua"),
  ]);
  const baiHoc = bai.find((b) => b.ma_bai === ma_bai) ?? notFound("bài học");
  return {
    baiHoc,
    youtubeId: parseYoutubeId(baiHoc.youtube_url),
    baiTap: bt
      .filter((t) => t.ma_bai === ma_bai)
      .map((t) => ({
        ...t,
        so_cau: ch.filter((q) => q.ma_bt === t.ma_bt).length,
        so_bai_nop: kq.filter((k) => k.ma_bt === t.ma_bt).length,
      })),
  };
}

// ---------- Bài tập ----------

export async function createExercise(repo: Repo, ma_bai: string, tieu_de: string): Promise<BaiTap> {
  const bai = await repo.list("baiHoc");
  if (!bai.some((b) => b.ma_bai === ma_bai)) notFound("bài học");
  const bt: BaiTap = { ma_bt: newId(), ma_bai, tieu_de, xem_dap_an: "sau_khi_nop", so_lan_toi_da: 1 };
  await repo.append("baiTap", bt);
  return bt;
}

export interface ExerciseEditorData {
  baiTap: BaiTap;
  baiHoc: BaiHoc;
  cauHoi: CauHoi[];
  so_bai_nop: number;
}

export async function getExerciseEditor(repo: Repo, ma_bt: string): Promise<ExerciseEditorData> {
  const [bt, bai, ch, kq] = await Promise.all([
    repo.list("baiTap"),
    repo.list("baiHoc"),
    repo.list("cauHoi"),
    repo.list("ketQua"),
  ]);
  const baiTap = bt.find((t) => t.ma_bt === ma_bt) ?? notFound("bài tập");
  const baiHoc = bai.find((b) => b.ma_bai === baiTap.ma_bai) ?? notFound("bài học");
  return {
    baiTap,
    baiHoc,
    cauHoi: ch.filter((q) => q.ma_bt === ma_bt).sort((a, b) => a.thu_tu - b.thu_tu),
    so_bai_nop: kq.filter((k) => k.ma_bt === ma_bt).length,
  };
}

export async function saveExercise(repo: Repo, input: SaveExerciseInput): Promise<void> {
  input.questions.forEach((q, i) => {
    const filled = OPTIONS.filter((k: Option) => q[k] !== "");
    if (filled.length < 2) throw new AppError(400, `Câu ${i + 1}: cần ít nhất 2 đáp án.`);
    if (q[q.dap_an] === "") throw new AppError(400, `Câu ${i + 1}: đáp án đúng (${q.dap_an}) đang để trống.`);
  });
  const updated = await repo.updateWhere("baiTap", (t) => t.ma_bt === input.ma_bt, {
    tieu_de: input.tieu_de,
    xem_dap_an: input.xem_dap_an,
    so_lan_toi_da: input.so_lan_toi_da,
  });
  if (updated === 0) notFound("bài tập");
  const rows: CauHoi[] = input.questions.map((q, i) => ({ ma_bt: input.ma_bt, thu_tu: i + 1, ...q }));
  await repo.replaceWhere("cauHoi", (q) => q.ma_bt === input.ma_bt, rows);
}

export async function deleteExercise(repo: Repo, ma_bt: string): Promise<string> {
  const bt = (await repo.list("baiTap")).find((t) => t.ma_bt === ma_bt) ?? notFound("bài tập");
  await repo.removeWhere("cauHoi", (q) => q.ma_bt === ma_bt);
  await repo.removeWhere("baiTap", (t) => t.ma_bt === ma_bt);
  return bt.ma_bai;
}

// ---------- Buổi học ----------

export interface SessionRow extends BuoiHoc {
  ten_lop: string;
  tieu_de_bai: string;
  si_so: number;
  so_co_mat: number;
}

export async function listSessions(repo: Repo): Promise<SessionRow[]> {
  const [buoi, lops, bai, hs, dd] = await Promise.all([
    repo.list("buoiHoc"),
    repo.list("lop"),
    repo.list("baiHoc"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
  ]);
  return buoi
    .map((b) => ({
      ...b,
      ten_lop: lops.find((l) => l.ma_lop === b.ma_lop)?.ten_lop ?? "(lớp đã xoá)",
      tieu_de_bai: bai.find((x) => x.ma_bai === b.ma_bai)?.tieu_de ?? "(bài đã xoá)",
      si_so: hs.filter((h) => h.ma_lop === b.ma_lop).length,
      so_co_mat: new Set(dd.filter((d) => d.ma_buoi === b.ma_buoi).map((d) => d.ma_hs)).size,
    }))
    .sort((a, b) => b.ngay.localeCompare(a.ngay));
}

export async function createSession(
  repo: Repo,
  input: { ma_lop: string; ma_bai: string; ngay: string },
): Promise<BuoiHoc> {
  const [lops, bai] = await Promise.all([repo.list("lop"), repo.list("baiHoc")]);
  if (!lops.some((l) => l.ma_lop === input.ma_lop)) notFound("lớp");
  if (!bai.some((b) => b.ma_bai === input.ma_bai)) notFound("bài học");
  const buoi: BuoiHoc = { ma_buoi: newId(8), ...input };
  await repo.append("buoiHoc", buoi);
  return buoi;
}

export async function deleteSession(repo: Repo, ma_buoi: string): Promise<void> {
  if ((await repo.removeWhere("buoiHoc", (b) => b.ma_buoi === ma_buoi)) === 0) notFound("buổi học");
}

export async function getFormOptions(repo: Repo): Promise<{ lop: Lop[]; baiHoc: BaiHoc[] }> {
  const [lop, baiHoc] = await Promise.all([repo.list("lop"), repo.list("baiHoc")]);
  return {
    lop: lop.sort((a, b) => byVi(a.ten_lop, b.ten_lop)),
    baiHoc: baiHoc.sort((a, b) => byVi(a.tieu_de, b.tieu_de)),
  };
}
```

- [ ] **Step 4: `src/app/quan-ly/actions.ts`**

```ts
"use server";

import { revalidatePath } from "next/cache";
import { signIn, signOut } from "@/auth";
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
```

Lưu ý: file `"use server"` chỉ được export hàm async. `guarded` không export nên hợp lệ. Nếu `signIn` (redirect) bị `runAction` bắt nhầm thì không sao vì `signIn` không đi qua `runAction`.

- [ ] **Step 5:** typecheck. Commit `feat: admin service, validation schemas and server actions`.

### Task A5: Trang đăng nhập + khung quản lý

- [ ] **Step 1: `src/app/quan-ly/dang-nhap/page.tsx`** (server component)
  - Nếu `getTeacher()` đã có → `redirect("/quan-ly")`.
  - Thẻ giữa màn hình: tiêu đề "TutorFlow · Quản lý", mô tả ngắn.
  - Nếu `devLoginEnabled`: `<form action={devSignInAction}>` với nút "Đăng nhập dev (chỉ local)" + dòng nhỏ "Chưa cấu hình Google OAuth — đăng nhập với tài khoản giaovien@demo.local".
  - Ngược lại: `<form action={googleSignInAction}>` với nút "Đăng nhập bằng Google".
  - Nếu URL có `?error=` (Auth.js chuyển về khi email không được phép) → hiện "Email này không có quyền quản lý. Hãy liên hệ người cài đặt để thêm email vào TEACHER_EMAILS." (`searchParams` là `Promise` ở Next 16).
- [ ] **Step 2: `src/app/quan-ly/(admin)/layout.tsx`** (server component)
  - `const teacher = await requireTeacherPage();`
  - Khung: thanh trên cùng "TutorFlow · Quản lý" + tên giáo viên + nút Đăng xuất (`<form action={signOutAction}>`).
  - Điều hướng: **Buổi học** (`/quan-ly/buoi-hoc`), **Lớp & Học sinh** (`/quan-ly/lop`), **Bài học & Bài tập** (`/quan-ly/bai-hoc`). Desktop: cột trái; mobile (<768px): hàng tab cuộn ngang dưới thanh trên. Mục đang mở được tô (dùng một client component nhỏ `admin-nav.tsx` với `usePathname`).
  - Nội dung: `max-w-5xl`, nền `bg-slate-50`.
- [ ] **Step 3: `src/app/quan-ly/(admin)/page.tsx`**: `redirect("/quan-ly/buoi-hoc")`.
- [ ] **Step 4:** typecheck + lint + build. Chạy `npx next dev -p 3123`, mở `/quan-ly` → bị chuyển tới `/quan-ly/dang-nhap` → bấm "Đăng nhập dev" → vào `/quan-ly/buoi-hoc` (trang trống tạm, có thể là placeholder đơn giản "Đang xây dựng" cho tới Đợt B). Đăng xuất hoạt động. Commit `feat: admin sign-in page and guarded admin shell`.

---

## ĐỢT B — Các màn hình quản lý

Mẫu chung cho mọi trang:
- `page.tsx` là **server component**: gọi `requireTeacherPage()` (layout đã chặn, gọi lại cho chắc), gọi service với `getRepo()`, bắt `AppError` 404 → `notFound()` hoặc thông báo, rồi truyền dữ liệu (plain object) cho một **client component** `*-client.tsx`.
- Client component gọi server action, dùng `useTransition` để hiện trạng thái đang lưu; nếu `!res.ok` hiện `res.error` (đỏ) cạnh form; thành công thì `router.refresh()` (action đã `revalidatePath`, refresh để chắc) và hiện thông báo ngắn màu xanh (tự ẩn sau ~3s).
- Xoá luôn qua `window.confirm("…")` với câu cụ thể (vd. "Xoá học sinh Nguyễn Văn An? Dữ liệu điểm danh và kết quả cũ vẫn được giữ.").
- Tạo một vài component dùng chung trong `src/components/admin/` nếu thấy lặp (Button, TextField, Notice, PageHeader) — giữ gọn.

### Task B1: Lớp & Học sinh

- [ ] `/quan-ly/lop` (`lop/page.tsx` + `lop-list-client.tsx`) — dữ liệu `listClasses`:
  - Form "Thêm lớp" (1 ô tên + nút Thêm) → `createClassAction`; thêm xong ô trống lại.
  - Danh sách thẻ lớp: tên, "N học sinh · M buổi học", bấm thẻ → `/quan-ly/lop/[maLop]`.
  - Trống → "Chưa có lớp nào. Thêm lớp đầu tiên ở trên."
- [ ] `/quan-ly/lop/[maLop]` (`page.tsx` + `class-detail-client.tsx`) — dữ liệu `getClassDetail`:
  - Đầu trang: link "← Tất cả lớp", tên lớp **sửa tại chỗ** (bấm "Đổi tên" → ô nhập + Lưu/Huỷ) → `renameClassAction`; nút "Xoá lớp" → `deleteClassAction` (lỗi 409 hiện rõ thông báo từ server); xoá thành công → `router.push("/quan-ly/lop")`.
  - Ô **"Dán danh sách học sinh"**: `<textarea>` "Mỗi dòng một tên", nút "Thêm N học sinh" (N đếm dòng không trống, cập nhật khi gõ) → `addStudentsAction({ names: text.split("\n") })`.
  - Bảng học sinh: STT, Họ tên (bấm để sửa tại chỗ: ô nhập, Enter = lưu, Esc = huỷ → `renameStudentAction`), "Đã điểm danh" (số buổi), "Bài đã nộp", nút xoá (icon/nút nhỏ) → `deleteStudentAction`. Mobile: bảng cuộn ngang hoặc chuyển thành thẻ.
  - Sĩ số ở tiêu đề bảng.
- [ ] typecheck + lint; commit `feat: manage classes and students`.

### Task B2: Bài học & Bài tập (danh sách)

- [ ] `/quan-ly/bai-hoc` (`page.tsx` + `lesson-list-client.tsx`) — dữ liệu `listLessons`:
  - Form "Tạo bài học": Tiêu đề, Link YouTube (không bắt buộc). Khi link hợp lệ (dùng `parseYoutubeId` ở client) hiện **video xem trước** (iframe `youtubeEmbedUrl`); link không hợp lệ → chữ đỏ "Link YouTube không hợp lệ" và khoá nút. → `createLessonAction`; xong `router.push` tới trang chi tiết bài vừa tạo.
  - Danh sách thẻ: tiêu đề, "N bài tập · M buổi học", có/không video → bấm vào chi tiết.
- [ ] `/quan-ly/bai-hoc/[maBai]` (`page.tsx` + `lesson-detail-client.tsx`) — dữ liệu `getLessonDetail`:
  - Form sửa tiêu đề + link YouTube với video xem trước (như trên) → `updateLessonAction`. Nút "Xoá bài học" → `deleteLessonAction` (hiện lỗi 409 nếu còn bài tập/buổi học); xong → `/quan-ly/bai-hoc`.
  - Mục **Bài tập**: danh sách thẻ (tên, "N câu", nhãn `XEM_DAP_AN_LABEL`, "Số lần: x" hoặc "Không giới hạn", "K lượt nộp") → bấm mở `/quan-ly/bai-tap/[maBt]`. Form nhỏ "Thêm bài tập" (tên) → `createExerciseAction` → `router.push` tới trình soạn của bài mới.
- [ ] typecheck + lint; commit `feat: manage lessons with YouTube preview and exercise list`.

### Task B3: Trình soạn bài tập

- [ ] `/quan-ly/bai-tap/[maBt]` (`page.tsx` + `exercise-editor.tsx`) — dữ liệu `getExerciseEditor`:
  - Link "← {tên bài học}" về `/quan-ly/bai-hoc/[maBai]`.
  - Nếu `so_bai_nop > 0`: banner vàng "Đã có K lượt nộp. Sửa câu hỏi sẽ không chấm lại điểm cũ."
  - **Cài đặt**: Tên bài tập; "Xem đáp án" = 3 nút chọn (radio dạng thẻ) *Không cho xem* / *Xem sau mỗi câu* / *Xem sau khi nộp* với 1 dòng giải thích dưới mỗi lựa chọn; "Số lần làm" = ô số (1–100) + checkbox "Không giới hạn" (→ 0).
  - **Câu hỏi**: state cục bộ là mảng `{ key: string (id ổn định cho dnd), noi_dung, A, B, C, D, dap_an }`. Mỗi câu là 1 thẻ:
    - Tay nắm kéo (⋮⋮) để **kéo thả đổi thứ tự** bằng `@dnd-kit/sortable` (`DndContext` + `SortableContext` + `verticalListSortingStrategy`, sensors Pointer + Keyboard, hoạt động bằng cảm ứng). Thêm nút ↑/↓ nhỏ làm phương án phụ cho mobile.
    - "Câu i", ô `textarea` nội dung, 4 ô đáp án A–D; mỗi ô có nút tròn bên trái — **bấm để đánh dấu đáp án đúng** (tô xanh). C và D có thể để trống (placeholder "(không bắt buộc)").
    - Nút "Nhân bản" (chèn bản sao ngay sau) và "Xoá câu".
  - Nút "+ Thêm câu hỏi" (thêm câu trống, `dap_an` mặc định "A", cuộn tới).
  - Kiểm tra phía client trước khi lưu (cùng luật với server: nội dung không trống, ≥2 đáp án, đáp án đúng không trống) → đánh dấu đỏ câu lỗi + thông báo tổng.
  - **Thanh lưu dính đáy** (sticky bottom): "Lưu" → `saveExerciseAction({ ma_bt, tieu_de, xem_dap_an, so_lan_toi_da, questions })` (bỏ `key`), trạng thái "Đang lưu…" / "Đã lưu ✓"; khi có thay đổi chưa lưu hiện "Chưa lưu" và cảnh báo `beforeunload`.
  - Nút **"Xem trước như học sinh"**: mở modal/khung hiển thị lần lượt từng câu giống trang làm bài (có thể tái dùng `QuestionView` từ `src/app/b/[maBuoi]/bai-tap/[maBt]/question-view.tsx` — được phép chuyển file đó vào `src/components/question-view.tsx` và sửa import ở trang học sinh), nút ◀ ▶, chọn đáp án hiện đúng/sai ngay (chỉ cục bộ, không gọi API).
  - Nút "Xoá bài tập" (cuối trang, đỏ) → `deleteExerciseAction` → `router.push("/quan-ly/bai-hoc/" + ma_bai)` (action trả về `ma_bai`).
- [ ] typecheck + lint; commit `feat: exercise editor with drag-and-drop questions and student preview`.

### Task B4: Buổi học (link + QR)

- [ ] `/quan-ly/buoi-hoc` (`page.tsx` + `session-manager-client.tsx` + `qr-code.tsx`) — dữ liệu `listSessions` + `getFormOptions`:
  - Form **"Tạo buổi học"**: chọn Lớp (select), Bài học (select), Ngày (`<input type="date">`, mặc định hôm nay theo giờ Việt Nam — tính bằng `toVnDate(new Date())` ở server và truyền xuống) → `createSessionAction`. Nếu chưa có lớp hoặc bài học → hướng dẫn kèm link tới trang tạo.
  - Tạo xong: **thẻ nổi bật** hiển thị link `${window.location.origin}/b/${ma_buoi}`, nút **Copy** (navigator.clipboard, đổi chữ thành "Đã copy ✓"), nút **Mở link**, **mã QR** to (component `qr-code.tsx`: `QRCode.toDataURL(url, { width: 320, margin: 1 })` trong `useEffect` → `<img>`), nút **"Chiếu QR toàn màn hình"** (overlay đen/trắng, QR thật to + link chữ to, bấm để đóng).
  - Danh sách buổi học (mới nhất trước), lọc theo lớp (select "Tất cả lớp"): mỗi dòng/thẻ: ngày (`formatVnDate`), lớp, bài học, "có mặt x/sĩ số", nút Copy link, nút QR (mở overlay như trên), nút Xoá → `deleteSessionAction` (confirm: "Xoá buổi học ngày …? Dữ liệu điểm danh và kết quả vẫn được giữ.").
  - Trống → "Chưa có buổi học nào."
- [ ] typecheck + lint + build; commit `feat: create sessions with shareable link and QR code`.

### Task B5: README + kiểm tra cuối

- [ ] README: thêm mục **"Đăng nhập giáo viên"**: local không cần cấu hình (nút Đăng nhập dev); production cần tạo OAuth client trên Google Cloud (**APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**, Authorized redirect URI: `https://<tên-app>.vercel.app/api/auth/callback/google`), đặt `AUTH_SECRET` (`npx auth secret` hoặc chuỗi ngẫu nhiên dài), `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `TEACHER_EMAILS` trên Vercel. Sửa câu "nội dung nhập trực tiếp vào Sheet" thành "soạn trên trang `/quan-ly`".
- [ ] Trang chủ `src/app/page.tsx`: thêm link nhỏ "Dành cho giáo viên → /quan-ly".
- [ ] `npm run typecheck && npm run lint && npm run build` qua. Commit `docs: teacher sign-in setup`.

---

## Kịch bản kiểm tra thủ công (chế độ demo)

1. `/quan-ly` → chuyển tới đăng nhập → "Đăng nhập dev" → vào Buổi học.
2. Lớp & Học sinh: tạo lớp "Lớp 11B"; dán 3 tên (có dòng trống) → thêm đúng 3; đổi tên 1 em; xoá 1 em; xoá lớp còn học sinh → báo lỗi 409 rõ ràng.
3. Bài học: tạo bài với link `youtu.be/...` → xem trước video; link sai → báo đỏ; thêm bài tập → vào trình soạn.
4. Trình soạn: thêm 3 câu, kéo câu 3 lên đầu, nhân bản 1 câu, đánh dấu đáp án, để trống đáp án đúng → báo lỗi; chọn "Xem sau mỗi câu", không giới hạn lượt → Lưu → tải lại trang vẫn giữ nguyên; Xem trước như học sinh hoạt động.
5. Buổi học: tạo buổi cho "Lớp 11B" + bài vừa tạo → copy link, QR hiện; mở link ở tab khác → trang học sinh thấy đúng lớp, video, bài tập mới; điểm danh → quay lại danh sách buổi học thấy "có mặt 1/2".
6. Bài tập `kt15` của demo (đã có lượt nộp sau khi làm thử) → banner vàng cảnh báo.
7. Đăng xuất → `/quan-ly/lop` chuyển về đăng nhập. Gọi thẳng server action khi đã đăng xuất (không cần thử thủ công) — được chặn bởi `requireTeacherAction`.
