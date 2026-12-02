# TutorFlow — Kế hoạch 1: Nền tảng + Luồng học sinh

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Học sinh mở link buổi học `/b/<ma_buoi>` → chọn tên → điểm danh → xem video → làm bài trắc nghiệm từng câu → nộp → xem điểm; dữ liệu đọc/ghi Google Sheet (hoặc bộ nhớ ở chế độ demo).

**Architecture:** Next.js 16 App Router. Logic thuần trong `src/lib/domain` (không I/O). Lưu trữ sau interface `Repo` với 2 cài đặt: `SheetsRepo` (Google Sheets API, cache TTL trong bộ nhớ, retry) và `FakeRepo` (bộ nhớ, dùng cho test và chế độ demo). `src/lib/student/service.ts` chứa nghiệp vụ học sinh trên `Repo`; Route Handlers chỉ parse input (zod) và gọi service. Trang học sinh là client component (chỉ render phía client vì dùng `localStorage`).

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript, Tailwind CSS 4, `@googleapis/sheets` 18.1.3, zod 4.6.7, Vitest 5.1.2, tsx 4.23.15. Node 22.

**Spec:** `docs/superpowers/specs/2026-12-02-tutorflow-mvp-design.md`

---

## Lộ trình 3 kế hoạch

1. **Kế hoạch 1 (file này):** nền tảng + luồng học sinh. Nội dung nhập bằng dữ liệu demo hoặc trực tiếp vào Sheet.
2. **Kế hoạch 2:** đăng nhập giáo viên (Auth.js), CRUD Lớp/Học sinh/Bài học/Bài tập/Buổi học, link + QR. Viết sau khi Kế hoạch 1 xong.
3. **Kế hoạch 3:** Tổng quan, lưới Điểm danh, Kết quả, xuất CSV, màn hướng dẫn cài đặt, README đầy đủ.

## Ghi chú lệch so với spec (cố ý)

- **Không có `GET /api/buoi/[ma_buoi]`**: trang `/b/[maBuoi]` là server component gọi thẳng `getSessionView`. Thêm `GET /api/buoi/[maBuoi]/trang-thai?ma_hs=` (trạng thái tất cả bài tập trong 1 lần đọc) để tiết kiệm quota Sheets.
- `GET /api/bai-tap/[maBt]` nhận thêm `ma_buoi` để kiểm tra bài tập thuộc buổi học.
- **Cache**: TTL trong bộ nhớ của `SheetsRepo` (nội dung 60s, nhật ký 5s, xoá cache tab ngay sau khi ghi). Cache theo tag của Next (`revalidateTag`) xem xét lại ở Kế hoạch 2 khi giáo viên sửa nội dung.
- **Số lượt nộp** tính theo cặp (`ma_bt`, `ma_hs`), không theo buổi.

## Cấu trúc file

```
.env.example                              biến môi trường mẫu
vitest.config.ts                          cấu hình test + alias "@"
scripts/seed-sheet.ts                     tạo tab + (tuỳ chọn) nạp dữ liệu demo vào Sheet
src/lib/errors.ts                         AppError(status, message)
src/lib/domain/types.ts                   kiểu dữ liệu các bảng
src/lib/domain/ids.ts                     newId()
src/lib/domain/time.ts                    giờ Việt Nam, định dạng ngày
src/lib/domain/text.ts                    bỏ dấu để tìm tên
src/lib/domain/youtube.ts                 tách ID YouTube, URL nhúng
src/lib/domain/grading.ts                 chấm điểm, đếm lượt
src/lib/domain/reveal.ts                  câu hỏi công khai (không đáp án), dữ liệu xem lại
src/lib/domain/labels.ts                  nhãn tiếng Việt
src/lib/repo/schema.ts                    định nghĩa tab + header
src/lib/repo/rows.ts                      chuyển dòng Sheet <-> object theo header
src/lib/repo/ttl-cache.ts                 cache TTL gộp request đang chạy
src/lib/repo/retry.ts                     retry + backoff cho lỗi Google
src/lib/repo/repo.ts                      interface Repo
src/lib/repo/fake-repo.ts                 FakeRepo (bộ nhớ)
src/lib/repo/demo-data.ts                 dữ liệu demo
src/lib/repo/sheets-repo.ts               SheetsRepo (Google Sheets)
src/lib/repo/index.ts                     getRepo(): Sheets nếu có env, demo nếu dev
src/lib/student/service.ts                nghiệp vụ học sinh
src/lib/student/schemas.ts                zod schema cho API
src/lib/api/http.ts                       handle() + map lỗi -> JSON
src/lib/client/storage.ts                 localStorage an toàn + khoá
src/lib/client/api.ts                     apiFetch() phía client
src/app/layout.tsx, globals.css, page.tsx
src/app/api/diem-danh/route.ts
src/app/api/buoi/[maBuoi]/trang-thai/route.ts
src/app/api/bai-tap/[maBt]/route.ts
src/app/api/bai-tap/[maBt]/kiem-tra/route.ts
src/app/api/bai-tap/[maBt]/nop/route.ts
src/components/error-screen.tsx
src/app/b/[maBuoi]/page.tsx               server: tải SessionView
src/app/b/[maBuoi]/session-shell.tsx      client: nạp SessionClient không SSR
src/app/b/[maBuoi]/session-client.tsx     điều phối chọn tên / bài học
src/app/b/[maBuoi]/name-picker.tsx        chọn tên + điểm danh
src/app/b/[maBuoi]/lesson-view.tsx        video + danh sách bài tập
src/app/b/[maBuoi]/bai-tap/[maBt]/page.tsx
src/app/b/[maBuoi]/bai-tap/[maBt]/quiz-shell.tsx
src/app/b/[maBuoi]/bai-tap/[maBt]/quiz-client.tsx   máy trạng thái làm bài
src/app/b/[maBuoi]/bai-tap/[maBt]/question-view.tsx
src/app/b/[maBuoi]/bai-tap/[maBt]/result-view.tsx
README.md
```

Mọi lệnh chạy trong thư mục gốc repo (`C:\learning\tutorflow`) bằng Git Bash.

---

### Task 0: Nhánh làm việc

- [ ] **Step 1: Tạo nhánh từ nhánh spec**

```bash
git checkout docs/mvp-spec
git checkout -b feat/plan-1-student-flow
```

Expected: `Switched to a new branch 'feat/plan-1-student-flow'`

---

### Task 1: Khung Next.js + Vitest

**Files:**
- Create: toàn bộ khung từ `create-next-app`, `vitest.config.ts`, `.env.example`
- Modify: `package.json` (scripts, deps), `.gitignore`

- [ ] **Step 1: Sinh khung vào thư mục tạm rồi chép vào repo**

```bash
npx --yes create-next-app@16.4.6 ../tutorflow-scaffold --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --skip-install --disable-git --yes
cp -rn ../tutorflow-scaffold/. ./
rm -rf ../tutorflow-scaffold
ls
```

Expected: thấy `package.json`, `src/`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `docs/`.

- [ ] **Step 2: Cài thư viện**

```bash
npm install
npm install @googleapis/sheets@18.1.3 zod@4.6.7
npm install -D vitest@5.1.2 tsx@4.23.15
```

Expected: không có lỗi `ERR!`.

- [ ] **Step 3: Thêm scripts**

```bash
npm pkg set scripts.test="vitest run --passWithNoTests" scripts.test:watch="vitest" scripts.typecheck="next typegen && tsc --noEmit" scripts.seed="node --env-file-if-exists=.env.local --import tsx scripts/seed-sheet.ts"
```

- [ ] **Step 4: Tạo `vitest.config.ts`**

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
```

- [ ] **Step 5: Tạo `.env.example` và cho phép commit nó**

`.env.example`:

```bash
# Bỏ trống cả 3 biến để chạy chế độ demo (dữ liệu trong bộ nhớ) khi `npm run dev`.
GOOGLE_SHEET_ID=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
# Dán nguyên private key, giữ các ký tự \n
GOOGLE_PRIVATE_KEY=
```

```bash
printf '\n!.env.example\n' >> .gitignore
```

- [ ] **Step 6: Kiểm tra khung chạy được**

```bash
npm test
npm run build
```

Expected: `npm test` báo `No test files found, exiting with code 0`; `npm run build` kết thúc với `✓ Compiled successfully` (hoặc tương đương) và không lỗi.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js 16 app with Vitest" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Kiểu dữ liệu, lỗi, mã ngẫu nhiên, thời gian, tìm tên

**Files:**
- Create: `src/lib/errors.ts`, `src/lib/domain/types.ts`, `src/lib/domain/ids.ts`, `src/lib/domain/time.ts`, `src/lib/domain/text.ts`, `src/lib/domain/labels.ts`
- Test: `src/lib/domain/ids.test.ts`, `src/lib/domain/time.test.ts`, `src/lib/domain/text.test.ts`

- [ ] **Step 1: Viết `src/lib/errors.ts` và `src/lib/domain/types.ts` (chỉ khai báo, không logic)**

`src/lib/errors.ts`:

```ts
/** Lỗi nghiệp vụ có mã HTTP và thông báo tiếng Việt hiển thị được cho người dùng. */
export class AppError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}
```

`src/lib/domain/types.ts`:

```ts
export type XemDapAn = "khong" | "sau_moi_cau" | "sau_khi_nop";
export type Option = "A" | "B" | "C" | "D";
export const OPTIONS: readonly Option[] = ["A", "B", "C", "D"];
export type Nguon = "hoc_sinh" | "giao_vien";

export interface Lop {
  ma_lop: string;
  ten_lop: string;
}

export interface HocSinh {
  ma_hs: string;
  ma_lop: string;
  ho_ten: string;
}

export interface BaiHoc {
  ma_bai: string;
  tieu_de: string;
  youtube_url: string;
}

export interface BaiTap {
  ma_bt: string;
  ma_bai: string;
  tieu_de: string;
  xem_dap_an: XemDapAn;
  /** 0 = không giới hạn */
  so_lan_toi_da: number;
}

export interface CauHoi {
  ma_bt: string;
  thu_tu: number;
  noi_dung: string;
  A: string;
  B: string;
  C: string;
  D: string;
  dap_an: Option;
}

export interface BuoiHoc {
  ma_buoi: string;
  ma_lop: string;
  /** YYYY-MM-DD */
  ngay: string;
  ma_bai: string;
}

export interface DiemDanh {
  thoi_gian: string;
  ma_buoi: string;
  ngay: string;
  ma_lop: string;
  ma_hs: string;
  ho_ten: string;
  nguon: Nguon;
}

export interface ChiTietCau {
  thu_tu: number;
  chon: Option | null;
  dung: boolean;
}

export interface KetQua {
  thoi_gian: string;
  ma_buoi: string;
  ma_bt: string;
  ma_hs: string;
  ho_ten: string;
  lan_thu: number;
  so_cau_dung: number;
  tong_so_cau: number;
  diem: number;
  chi_tiet: ChiTietCau[];
}
```

`src/lib/domain/labels.ts`:

```ts
import type { XemDapAn } from "./types";

export const XEM_DAP_AN_LABEL: Record<XemDapAn, string> = {
  khong: "Không xem đáp án",
  sau_moi_cau: "Xem đáp án sau mỗi câu",
  sau_khi_nop: "Xem đáp án sau khi nộp",
};
```

- [ ] **Step 2: Viết test thất bại cho ids/time/text**

`src/lib/domain/ids.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { newId } from "./ids";

describe("newId", () => {
  it("sinh 6 ký tự a-z0-9 mặc định", () => {
    expect(newId()).toMatch(/^[a-z0-9]{6}$/);
  });

  it("nhận độ dài tuỳ chọn", () => {
    expect(newId(8)).toMatch(/^[a-z0-9]{8}$/);
  });

  it("hầu như không trùng", () => {
    const ids = new Set(Array.from({ length: 200 }, () => newId()));
    expect(ids.size).toBe(200);
  });
});
```

`src/lib/domain/time.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { formatVnDate, toVnDate, toVnIso } from "./time";

describe("time", () => {
  it("toVnIso đổi sang giờ +07:00", () => {
    expect(toVnIso(new Date("2026-12-07T17:30:00Z"))).toBe("2026-12-08T00:30:00.000+07:00");
  });

  it("toVnDate lấy ngày theo giờ Việt Nam", () => {
    expect(toVnDate(new Date("2026-12-07T17:30:00Z"))).toBe("2026-12-08");
  });

  it("formatVnDate đổi YYYY-MM-DD thành DD/MM/YYYY", () => {
    expect(formatVnDate("2026-12-07")).toBe("07/12/2026");
  });

  it("formatVnDate giữ nguyên chuỗi không hợp lệ", () => {
    expect(formatVnDate("hôm nay")).toBe("hôm nay");
  });
});
```

`src/lib/domain/text.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { normalizeForSearch } from "./text";

describe("normalizeForSearch", () => {
  it("bỏ dấu, đ -> d, chữ thường, gọn khoảng trắng", () => {
    expect(normalizeForSearch("  Đặng  Thị Ánh ")).toBe("dang thi anh");
  });

  it("tìm không dấu khớp tên có dấu", () => {
    expect(normalizeForSearch("Nguyễn Văn An").includes(normalizeForSearch("van an"))).toBe(true);
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận thất bại**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./ids"` (và tương tự cho `./time`, `./text`).

- [ ] **Step 4: Viết code**

`src/lib/domain/ids.ts`:

```ts
const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Mã ngắn ngẫu nhiên dùng cho ma_lop, ma_buoi, ... (khó đoán, dễ đọc). */
export function newId(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}
```

`src/lib/domain/time.ts`:

```ts
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

/** ISO 8601 theo giờ Việt Nam, vd. 2026-12-07T19:02:03.000+07:00 */
export function toVnIso(date: Date): string {
  return new Date(date.getTime() + VN_OFFSET_MS).toISOString().replace("Z", "+07:00");
}

/** YYYY-MM-DD theo giờ Việt Nam */
export function toVnDate(date: Date): string {
  return toVnIso(date).slice(0, 10);
}

/** YYYY-MM-DD -> DD/MM/YYYY; chuỗi khác giữ nguyên */
export function formatVnDate(ngay: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ngay);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ngay;
}
```

`src/lib/domain/text.ts`:

```ts
/** Chuẩn hoá để tìm tên không phân biệt dấu/hoa thường. */
export function normalizeForSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
```

- [ ] **Step 5: Chạy test, xác nhận qua**

Run: `npm test`
Expected: PASS — 3 file, 9 test.

- [ ] **Step 6: Commit**

```bash
git add src/lib
git commit -m "feat: add domain types, ids, time and search helpers" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Tách ID YouTube

**Files:**
- Create: `src/lib/domain/youtube.ts`
- Test: `src/lib/domain/youtube.test.ts`

- [ ] **Step 1: Viết test thất bại**

```ts
import { describe, expect, it } from "vitest";
import { parseYoutubeId, youtubeEmbedUrl } from "./youtube";

const ID = "M7lc1UVf-VE";

describe("parseYoutubeId", () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`],
    [`https://www.youtube.com/watch?v=${ID}&t=42s`],
    [`https://m.youtube.com/watch?v=${ID}`],
    [`https://youtu.be/${ID}?si=abc`],
    [`https://www.youtube.com/shorts/${ID}`],
    [`https://www.youtube.com/embed/${ID}`],
    [`https://www.youtube-nocookie.com/embed/${ID}`],
    [`https://www.youtube.com/live/${ID}`],
    [`  ${ID}  `],
  ])("nhận %s", (input) => {
    expect(parseYoutubeId(input)).toBe(ID);
  });

  it.each([
    ["https://vimeo.com/123456"],
    ["không phải link"],
    ["https://www.youtube.com/watch?v=ngan"],
    [""],
  ])("từ chối %s", (input) => {
    expect(parseYoutubeId(input)).toBeNull();
  });
});

describe("youtubeEmbedUrl", () => {
  it("dùng youtube-nocookie", () => {
    expect(youtubeEmbedUrl(ID)).toBe(`https://www.youtube-nocookie.com/embed/${ID}`);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/domain/youtube.test.ts`
Expected: FAIL — `Failed to resolve import "./youtube"`.

- [ ] **Step 3: Viết code**

```ts
const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Trả về ID 11 ký tự từ mọi dạng link YouTube phổ biến, hoặc null. */
export function parseYoutubeId(input: string): string | null {
  const raw = input.trim();
  if (ID_RE.test(raw)) return raw;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m)\./, "");
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = url.pathname.slice(1).split("/")[0] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      candidate = url.searchParams.get("v");
    } else {
      const m = /^\/(embed|shorts|live)\/([^/]+)/.exec(url.pathname);
      if (m) candidate = m[2];
    }
  }

  return candidate && ID_RE.test(candidate) ? candidate : null;
}

export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}`;
}
```

- [ ] **Step 4: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/domain/youtube.test.ts`
Expected: PASS — 14 test.

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/youtube.ts src/lib/domain/youtube.test.ts
git commit -m "feat: parse YouTube links into video ids" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Chấm điểm và đếm lượt

**Files:**
- Create: `src/lib/domain/grading.ts`
- Test: `src/lib/domain/grading.test.ts`

- [ ] **Step 1: Viết test thất bại**

```ts
import { describe, expect, it } from "vitest";
import type { CauHoi, Option } from "./types";
import { attemptsLeft, canSubmit, gradeSubmission, scoreOutOf10 } from "./grading";

function q(thu_tu: number, dap_an: Option): CauHoi {
  return { ma_bt: "t", thu_tu, noi_dung: `Câu ${thu_tu}`, A: "a", B: "b", C: "c", D: "d", dap_an };
}

describe("scoreOutOf10", () => {
  it.each([
    [2, 3, 6.67],
    [1, 3, 3.33],
    [7, 8, 8.75],
    [3, 3, 10],
    [0, 4, 0],
    [0, 0, 0],
  ])("%i/%i câu -> %f điểm", (correct, total, expected) => {
    expect(scoreOutOf10(correct, total)).toBe(expected);
  });
});

describe("gradeSubmission", () => {
  it("chấm theo thứ tự câu, câu bỏ trống là sai", () => {
    const result = gradeSubmission([q(2, "B"), q(1, "A"), q(3, "C")], { 1: "A", 2: "C" });
    expect(result).toEqual({
      so_cau_dung: 1,
      tong_so_cau: 3,
      diem: 3.33,
      chi_tiet: [
        { thu_tu: 1, chon: "A", dung: true },
        { thu_tu: 2, chon: "C", dung: false },
        { thu_tu: 3, chon: null, dung: false },
      ],
    });
  });
});

describe("attemptsLeft / canSubmit", () => {
  it("0 = không giới hạn", () => {
    expect(attemptsLeft(0, 5)).toBeNull();
    expect(canSubmit(0, 99)).toBe(true);
  });

  it("đếm lượt còn lại, không âm", () => {
    expect(attemptsLeft(2, 1)).toBe(1);
    expect(attemptsLeft(2, 3)).toBe(0);
    expect(canSubmit(1, 0)).toBe(true);
    expect(canSubmit(1, 1)).toBe(false);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/domain/grading.test.ts`
Expected: FAIL — `Failed to resolve import "./grading"`.

- [ ] **Step 3: Viết code**

```ts
import type { CauHoi, ChiTietCau, Option } from "./types";

/** Câu trả lời theo thu_tu. */
export type Answers = Record<number, Option | null | undefined>;

export interface GradeResult {
  so_cau_dung: number;
  tong_so_cau: number;
  diem: number;
  chi_tiet: ChiTietCau[];
}

/** Quy về thang 10, làm tròn 2 chữ số thập phân. */
export function scoreOutOf10(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 1000) / 100;
}

export function gradeSubmission(questions: CauHoi[], answers: Answers): GradeResult {
  const sorted = [...questions].sort((a, b) => a.thu_tu - b.thu_tu);
  const chi_tiet = sorted.map((q) => {
    const chon = answers[q.thu_tu] ?? null;
    return { thu_tu: q.thu_tu, chon, dung: chon === q.dap_an };
  });
  const so_cau_dung = chi_tiet.filter((c) => c.dung).length;
  return {
    so_cau_dung,
    tong_so_cau: sorted.length,
    diem: scoreOutOf10(so_cau_dung, sorted.length),
    chi_tiet,
  };
}

/** null = không giới hạn (so_lan_toi_da <= 0). */
export function attemptsLeft(max: number, used: number): number | null {
  if (max <= 0) return null;
  return Math.max(0, max - used);
}

export function canSubmit(max: number, used: number): boolean {
  const left = attemptsLeft(max, used);
  return left === null || left > 0;
}
```

- [ ] **Step 4: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/domain/grading.test.ts`
Expected: PASS — 9 test.

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/grading.ts src/lib/domain/grading.test.ts
git commit -m "feat: grade submissions on a 10-point scale and count attempts" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Ẩn đáp án và dữ liệu xem lại

**Files:**
- Create: `src/lib/domain/reveal.ts`
- Test: `src/lib/domain/reveal.test.ts`

- [ ] **Step 1: Viết test thất bại**

```ts
import { describe, expect, it } from "vitest";
import type { CauHoi } from "./types";
import { buildReview, toPublicQuestion } from "./reveal";

const q1: CauHoi = { ma_bt: "t", thu_tu: 1, noi_dung: "Một?", A: "a", B: "b", C: "c", D: "d", dap_an: "A" };
const q2: CauHoi = { ma_bt: "t", thu_tu: 2, noi_dung: "Hai?", A: "x", B: "y", C: "", D: "", dap_an: "B" };

describe("toPublicQuestion", () => {
  it("bỏ đáp án trống và không chứa dap_an", () => {
    const pub = toPublicQuestion(q2);
    expect(pub).toEqual({
      thu_tu: 2,
      noi_dung: "Hai?",
      options: [
        { key: "A", text: "x" },
        { key: "B", text: "y" },
      ],
    });
    expect(JSON.stringify(pub)).not.toContain(`"dap_an"`);
  });
});

describe("buildReview", () => {
  it("chế độ khong -> null", () => {
    expect(buildReview("khong", [q1], [{ thu_tu: 1, chon: "A", dung: true }])).toBeNull();
  });

  it("sắp theo thu_tu, câu không có chi tiết coi như bỏ trống", () => {
    const review = buildReview("sau_khi_nop", [q2, q1], [{ thu_tu: 2, chon: "A", dung: false }]);
    expect(review).toEqual([
      { ...toPublicQuestion(q1), chon: null, dap_an: "A", dung: false },
      { ...toPublicQuestion(q2), chon: "A", dap_an: "B", dung: false },
    ]);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/domain/reveal.test.ts`
Expected: FAIL — `Failed to resolve import "./reveal"`.

- [ ] **Step 3: Viết code**

```ts
import type { CauHoi, ChiTietCau, Option, XemDapAn } from "./types";
import { OPTIONS } from "./types";

export interface PublicOption {
  key: Option;
  text: string;
}

/** Câu hỏi gửi cho học sinh: KHÔNG có đáp án đúng. */
export interface PublicQuestion {
  thu_tu: number;
  noi_dung: string;
  options: PublicOption[];
}

export interface ReviewItem extends PublicQuestion {
  chon: Option | null;
  dap_an: Option;
  dung: boolean;
}

export function toPublicQuestion(q: CauHoi): PublicQuestion {
  return {
    thu_tu: q.thu_tu,
    noi_dung: q.noi_dung,
    options: OPTIONS.filter((k) => q[k].trim() !== "").map((k) => ({ key: k, text: q[k] })),
  };
}

/** Dữ liệu xem lại sau khi nộp; null nếu chế độ không cho xem đáp án. */
export function buildReview(
  mode: XemDapAn,
  questions: CauHoi[],
  chiTiet: ChiTietCau[],
): ReviewItem[] | null {
  if (mode === "khong") return null;
  const byThuTu = new Map(chiTiet.map((c) => [c.thu_tu, c]));
  return [...questions]
    .sort((a, b) => a.thu_tu - b.thu_tu)
    .map((q) => {
      const c = byThuTu.get(q.thu_tu);
      return { ...toPublicQuestion(q), chon: c?.chon ?? null, dap_an: q.dap_an, dung: c?.dung ?? false };
    });
}
```

- [ ] **Step 4: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/domain/reveal.test.ts`
Expected: PASS — 3 test.

- [ ] **Step 5: Commit**

```bash
git add src/lib/domain/reveal.ts src/lib/domain/reveal.test.ts
git commit -m "feat: strip answers from public questions and build review data" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Định nghĩa tab Sheet và chuyển đổi dòng

**Files:**
- Create: `src/lib/repo/schema.ts`, `src/lib/repo/rows.ts`
- Test: `src/lib/repo/rows.test.ts`

- [ ] **Step 1: Viết `src/lib/repo/schema.ts` (khai báo)**

```ts
import type { BaiHoc, BaiTap, BuoiHoc, CauHoi, DiemDanh, HocSinh, KetQua, Lop } from "@/lib/domain/types";

export type FieldKind = "string" | "number" | "json";

export interface RowTypes {
  lop: Lop;
  hocSinh: HocSinh;
  baiHoc: BaiHoc;
  baiTap: BaiTap;
  cauHoi: CauHoi;
  buoiHoc: BuoiHoc;
  diemDanh: DiemDanh;
  ketQua: KetQua;
}

export type TabKey = keyof RowTypes;

export interface TabDef<T> {
  /** Tên tab trong Google Sheet */
  name: string;
  /** Thứ tự khai báo = thứ tự cột khi tạo header */
  fields: { [K in keyof T]-?: FieldKind };
}

export const TABS: { [K in TabKey]: TabDef<RowTypes[K]> } = {
  lop: { name: "Lớp", fields: { ma_lop: "string", ten_lop: "string" } },
  hocSinh: { name: "Học sinh", fields: { ma_hs: "string", ma_lop: "string", ho_ten: "string" } },
  baiHoc: { name: "Bài học", fields: { ma_bai: "string", tieu_de: "string", youtube_url: "string" } },
  baiTap: {
    name: "Bài tập",
    fields: { ma_bt: "string", ma_bai: "string", tieu_de: "string", xem_dap_an: "string", so_lan_toi_da: "number" },
  },
  cauHoi: {
    name: "Câu hỏi",
    fields: {
      ma_bt: "string",
      thu_tu: "number",
      noi_dung: "string",
      A: "string",
      B: "string",
      C: "string",
      D: "string",
      dap_an: "string",
    },
  },
  buoiHoc: { name: "Buổi học", fields: { ma_buoi: "string", ma_lop: "string", ngay: "string", ma_bai: "string" } },
  diemDanh: {
    name: "Điểm danh",
    fields: {
      thoi_gian: "string",
      ma_buoi: "string",
      ngay: "string",
      ma_lop: "string",
      ma_hs: "string",
      ho_ten: "string",
      nguon: "string",
    },
  },
  ketQua: {
    name: "Kết quả",
    fields: {
      thoi_gian: "string",
      ma_buoi: "string",
      ma_bt: "string",
      ma_hs: "string",
      ho_ten: "string",
      lan_thu: "number",
      so_cau_dung: "number",
      tong_so_cau: "number",
      diem: "number",
      chi_tiet: "json",
    },
  },
};

export const TAB_KEYS = Object.keys(TABS) as TabKey[];

export function headersOf(key: TabKey): string[] {
  return Object.keys(TABS[key].fields);
}
```

- [ ] **Step 2: Viết test thất bại cho `rows.ts`**

```ts
import { describe, expect, it } from "vitest";
import type { KetQua } from "@/lib/domain/types";
import { decodeRow, encodeRow, valuesToRecords } from "./rows";
import { headersOf } from "./schema";

describe("valuesToRecords", () => {
  it("map theo header (đã trim), bỏ dòng trống, ô thiếu thành chuỗi rỗng", () => {
    expect(
      valuesToRecords([
        ["ma_lop", " ten_lop "],
        ["l1", "Lớp A"],
        ["", ""],
        ["l2"],
      ]),
    ).toEqual([
      { ma_lop: "l1", ten_lop: "Lớp A" },
      { ma_lop: "l2", ten_lop: "" },
    ]);
  });

  it("không có dữ liệu -> mảng rỗng", () => {
    expect(valuesToRecords(undefined)).toEqual([]);
    expect(valuesToRecords([])).toEqual([]);
  });
});

describe("decodeRow", () => {
  it("đổi số (chấp nhận dấu phẩy thập phân) và JSON", () => {
    const row = decodeRow("ketQua", {
      thoi_gian: "t",
      ma_buoi: "s",
      ma_bt: "b",
      ma_hs: "h",
      ho_ten: "An",
      lan_thu: "2",
      so_cau_dung: "3",
      tong_so_cau: "4",
      diem: "7,5",
      chi_tiet: '[{"thu_tu":1,"chon":"A","dung":true}]',
    });
    expect(row.lan_thu).toBe(2);
    expect(row.diem).toBe(7.5);
    expect(row.chi_tiet).toEqual([{ thu_tu: 1, chon: "A", dung: true }]);
  });

  it("JSON hỏng -> [], số trống -> 0, cột thiếu -> chuỗi rỗng", () => {
    const row = decodeRow("ketQua", { chi_tiet: "không phải json", diem: "" });
    expect(row.chi_tiet).toEqual([]);
    expect(row.diem).toBe(0);
    expect(row.ho_ten).toBe("");
  });
});

describe("encodeRow", () => {
  it("theo thứ tự header thật của Sheet, cột lạ để trống", () => {
    const row: KetQua = {
      thoi_gian: "t",
      ma_buoi: "s",
      ma_bt: "b",
      ma_hs: "h",
      ho_ten: "An",
      lan_thu: 1,
      so_cau_dung: 2,
      tong_so_cau: 3,
      diem: 6.67,
      chi_tiet: [{ thu_tu: 1, chon: null, dung: false }],
    };
    expect(encodeRow("ketQua", row, ["diem", "ghi_chu", "ho_ten", "chi_tiet"])).toEqual([
      "6.67",
      "",
      "An",
      '[{"thu_tu":1,"chon":null,"dung":false}]',
    ]);
  });
});

describe("headersOf", () => {
  it("theo thứ tự khai báo", () => {
    expect(headersOf("lop")).toEqual(["ma_lop", "ten_lop"]);
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/repo/rows.test.ts`
Expected: FAIL — `Failed to resolve import "./rows"`.

- [ ] **Step 4: Viết `src/lib/repo/rows.ts`**

```ts
import { type FieldKind, type RowTypes, TABS, type TabKey } from "./schema";

export type RawRecord = Record<string, string>;

/** Dòng đầu là header; các dòng sau thành object theo tên header. */
export function valuesToRecords(values: unknown[][] | null | undefined): RawRecord[] {
  if (!values || values.length === 0) return [];
  const headers = values[0].map((h) => String(h ?? "").trim());
  const out: RawRecord[] = [];
  for (const row of values.slice(1)) {
    const cells = headers.map((_, i) => String(row[i] ?? "").trim());
    if (cells.every((c) => c === "")) continue;
    const rec: RawRecord = {};
    headers.forEach((h, i) => {
      if (h) rec[h] = cells[i];
    });
    out.push(rec);
  }
  return out;
}

function fieldsOf(key: TabKey): Record<string, FieldKind> {
  return TABS[key].fields as Record<string, FieldKind>;
}

export function decodeRow<K extends TabKey>(key: K, rec: RawRecord): RowTypes[K] {
  const obj: Record<string, unknown> = {};
  for (const [name, kind] of Object.entries(fieldsOf(key))) {
    const raw = rec[name] ?? "";
    if (kind === "number") {
      const n = Number(raw.replace(",", "."));
      obj[name] = Number.isFinite(n) ? n : 0;
    } else if (kind === "json") {
      try {
        obj[name] = raw ? JSON.parse(raw) : [];
      } catch {
        obj[name] = [];
      }
    } else {
      obj[name] = raw;
    }
  }
  return obj as RowTypes[K];
}

/** Xếp giá trị theo `headers` (header thật đang có trên Sheet). */
export function encodeRow<K extends TabKey>(key: K, row: RowTypes[K], headers: string[]): string[] {
  const fields = fieldsOf(key);
  const r = row as unknown as Record<string, unknown>;
  return headers.map((h) => {
    const kind = fields[h];
    if (!kind) return "";
    const v = r[h];
    if (kind === "json") return JSON.stringify(v ?? []);
    return v === undefined || v === null ? "" : String(v);
  });
}
```

- [ ] **Step 5: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/repo/rows.test.ts`
Expected: PASS — 6 test.

- [ ] **Step 6: Commit**

```bash
git add src/lib/repo
git commit -m "feat: define sheet tabs and header-based row mapping" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Cache TTL và retry

**Files:**
- Create: `src/lib/repo/ttl-cache.ts`, `src/lib/repo/retry.ts`
- Test: `src/lib/repo/ttl-cache.test.ts`, `src/lib/repo/retry.test.ts`

- [ ] **Step 1: Viết test thất bại**

`src/lib/repo/ttl-cache.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { TtlCache } from "./ttl-cache";

describe("TtlCache", () => {
  it("dùng lại trong TTL, tải lại khi hết hạn", async () => {
    let t = 0;
    const cache = new TtlCache(() => t);
    const load = vi.fn().mockResolvedValueOnce("a").mockResolvedValueOnce("b");
    expect(await cache.get("k", 100, load)).toBe("a");
    t = 50;
    expect(await cache.get("k", 100, load)).toBe("a");
    t = 150;
    expect(await cache.get("k", 100, load)).toBe("b");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("gộp các lần gọi đồng thời thành 1 lần tải", async () => {
    const cache = new TtlCache(() => 0);
    let resolve: (v: string) => void = () => {};
    const load = vi.fn(() => new Promise<string>((r) => (resolve = r)));
    const p1 = cache.get("k", 100, load);
    const p2 = cache.get("k", 100, load);
    resolve("x");
    expect(await p1).toBe("x");
    expect(await p2).toBe("x");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("không cache lỗi", async () => {
    const cache = new TtlCache(() => 0);
    const load = vi.fn().mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce("ok");
    await expect(cache.get("k", 100, load)).rejects.toThrow("boom");
    expect(await cache.get("k", 100, load)).toBe("ok");
  });

  it("invalidate buộc tải lại", async () => {
    const cache = new TtlCache(() => 0);
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    expect(await cache.get("k", 100, load)).toBe(1);
    cache.invalidate("k");
    expect(await cache.get("k", 100, load)).toBe(2);
  });
});
```

`src/lib/repo/retry.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { isRetryableGoogleError, withRetry } from "./retry";

function recorder() {
  const sleeps: number[] = [];
  return { sleeps, sleep: async (ms: number) => void sleeps.push(ms) };
}

describe("withRetry", () => {
  it("thử lại lỗi 429/5xx với backoff rồi thành công", async () => {
    const { sleeps, sleep } = recorder();
    const fn = vi.fn().mockRejectedValueOnce({ status: 429 }).mockRejectedValueOnce({ status: 503 }).mockResolvedValueOnce("ok");
    await expect(withRetry(fn, { sleep })).resolves.toBe("ok");
    expect(sleeps).toEqual([500, 1000]);
  });

  it("không thử lại lỗi 400", async () => {
    const { sleep } = recorder();
    const fn = vi.fn().mockRejectedValue({ status: 400 });
    await expect(withRetry(fn, { sleep })).rejects.toEqual({ status: 400 });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("bỏ cuộc sau 3 lần thử lại", async () => {
    const { sleeps, sleep } = recorder();
    const fn = vi.fn().mockRejectedValue({ status: 500 });
    await expect(withRetry(fn, { sleep })).rejects.toEqual({ status: 500 });
    expect(fn).toHaveBeenCalledTimes(4);
    expect(sleeps).toEqual([500, 1000, 2000]);
  });
});

describe("isRetryableGoogleError", () => {
  it.each([
    [{ status: 429 }, true],
    [{ response: { status: 502 } }, true],
    [{ code: 503 }, true],
    [{ code: "ECONNRESET" }, true],
    [{ status: 403 }, false],
    [new Error("x"), false],
    [null, false],
  ])("%j -> %s", (e, expected) => {
    expect(isRetryableGoogleError(e)).toBe(expected);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/repo/ttl-cache.test.ts src/lib/repo/retry.test.ts`
Expected: FAIL — không resolve được `./ttl-cache`, `./retry`.

- [ ] **Step 3: Viết code**

`src/lib/repo/ttl-cache.ts`:

```ts
interface Entry {
  value: Promise<unknown>;
  expires: number;
}

/** Cache theo khoá có hạn dùng; các lần gọi đồng thời dùng chung 1 promise; lỗi không được cache. */
export class TtlCache {
  private entries = new Map<string, Entry>();
  private readonly now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  get<V>(key: string, ttlMs: number, load: () => Promise<V>): Promise<V> {
    const hit = this.entries.get(key);
    if (hit && hit.expires > this.now()) return hit.value as Promise<V>;
    const value = load();
    this.entries.set(key, { value, expires: this.now() + ttlMs });
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    return value;
  }

  invalidate(key: string): void {
    this.entries.delete(key);
  }
}
```

`src/lib/repo/retry.ts`:

```ts
export interface RetryOptions {
  retries?: number;
  baseMs?: number;
  isRetryable?: (e: unknown) => boolean;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function isRetryableGoogleError(e: unknown): boolean {
  if (typeof e !== "object" || e === null) return false;
  const err = e as { status?: unknown; code?: unknown; response?: { status?: unknown } };
  const status = Number(err.status ?? err.response?.status ?? err.code);
  if (status === 429 || (status >= 500 && status < 600)) return true;
  return err.code === "ECONNRESET" || err.code === "ETIMEDOUT";
}

/** Thử lại với backoff 500ms, 1s, 2s... cho lỗi tạm thời. */
export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T> {
  const { retries = 3, baseMs = 500, isRetryable = isRetryableGoogleError, sleep = defaultSleep } = opts;
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= retries || !isRetryable(e)) throw e;
      await sleep(baseMs * 2 ** attempt);
    }
  }
}
```

- [ ] **Step 4: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/repo/ttl-cache.test.ts src/lib/repo/retry.test.ts`
Expected: PASS — 14 test.

- [ ] **Step 5: Commit**

```bash
git add src/lib/repo/ttl-cache.ts src/lib/repo/ttl-cache.test.ts src/lib/repo/retry.ts src/lib/repo/retry.test.ts
git commit -m "feat: add TTL cache and retry with backoff for Google calls" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Interface Repo, FakeRepo, dữ liệu demo

**Files:**
- Create: `src/lib/repo/repo.ts`, `src/lib/repo/fake-repo.ts`, `src/lib/repo/demo-data.ts`
- Test: `src/lib/repo/fake-repo.test.ts`

- [ ] **Step 1: Viết `src/lib/repo/repo.ts`**

```ts
import type { RowTypes, TabKey } from "./schema";

/** Nơi duy nhất biết về lưu trữ. Kế hoạch 2 sẽ thêm update/remove/replace. */
export interface Repo {
  list<K extends TabKey>(tab: K): Promise<RowTypes[K][]>;
  append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void>;
}
```

- [ ] **Step 2: Viết test thất bại**

`src/lib/repo/fake-repo.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { OPTIONS } from "@/lib/domain/types";
import { DEMO_DATA } from "./demo-data";
import { FakeRepo } from "./fake-repo";

describe("FakeRepo", () => {
  it("list trả bản sao, append thêm dòng", async () => {
    const repo = new FakeRepo({ lop: [{ ma_lop: "l1", ten_lop: "A" }] });
    const rows = await repo.list("lop");
    rows[0].ten_lop = "đã sửa ngoài";
    await repo.append("lop", { ma_lop: "l2", ten_lop: "B" });
    expect(await repo.list("lop")).toEqual([
      { ma_lop: "l1", ten_lop: "A" },
      { ma_lop: "l2", ten_lop: "B" },
    ]);
    expect(await repo.list("ketQua")).toEqual([]);
  });

  it("không làm thay đổi dữ liệu khởi tạo", async () => {
    const initial = { lop: [{ ma_lop: "l1", ten_lop: "A" }] };
    const repo = new FakeRepo(initial);
    await repo.append("lop", { ma_lop: "l2", ten_lop: "B" });
    expect(initial.lop).toHaveLength(1);
  });
});

describe("DEMO_DATA", () => {
  it("nhất quán: mọi khoá ngoại tồn tại, đáp án trỏ vào lựa chọn không trống", () => {
    const d = DEMO_DATA;
    const lopIds = new Set(d.lop?.map((l) => l.ma_lop));
    const baiIds = new Set(d.baiHoc?.map((b) => b.ma_bai));
    const btIds = new Set(d.baiTap?.map((t) => t.ma_bt));
    d.hocSinh?.forEach((h) => expect(lopIds.has(h.ma_lop)).toBe(true));
    d.baiTap?.forEach((t) => expect(baiIds.has(t.ma_bai)).toBe(true));
    d.buoiHoc?.forEach((b) => {
      expect(lopIds.has(b.ma_lop)).toBe(true);
      expect(baiIds.has(b.ma_bai)).toBe(true);
    });
    d.cauHoi?.forEach((q) => {
      expect(btIds.has(q.ma_bt)).toBe(true);
      expect(OPTIONS).toContain(q.dap_an);
      expect(q[q.dap_an].trim()).not.toBe("");
    });
    btIds.forEach((id) => expect(d.cauHoi?.some((q) => q.ma_bt === id)).toBe(true));
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/repo/fake-repo.test.ts`
Expected: FAIL — không resolve được `./demo-data`, `./fake-repo`.

- [ ] **Step 4: Viết code**

`src/lib/repo/fake-repo.ts`:

```ts
import type { Repo } from "./repo";
import type { RowTypes, TabKey } from "./schema";

export type FakeData = { [K in TabKey]?: RowTypes[K][] };
type Store = { [K in TabKey]: RowTypes[K][] };

function emptyStore(): Store {
  return { lop: [], hocSinh: [], baiHoc: [], baiTap: [], cauHoi: [], buoiHoc: [], diemDanh: [], ketQua: [] };
}

/** Repo trong bộ nhớ: dùng cho test và chế độ demo khi chạy local. */
export class FakeRepo implements Repo {
  private data: Store;

  constructor(initial: FakeData = {}) {
    this.data = { ...emptyStore(), ...structuredClone(initial) } as Store;
  }

  async list<K extends TabKey>(tab: K): Promise<RowTypes[K][]> {
    return structuredClone(this.data[tab]);
  }

  async append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void> {
    (this.data[tab] as RowTypes[K][]).push(structuredClone(row));
  }
}
```

`src/lib/repo/demo-data.ts`:

```ts
import type { FakeData } from "./fake-repo";

/** Dữ liệu mẫu cho chế độ demo và `npm run seed -- --demo`. */
export const DEMO_DATA: FakeData = {
  lop: [{ ma_lop: "lop10a", ten_lop: "Lớp 10A - Toán" }],
  hocSinh: [
    { ma_hs: "hs001", ma_lop: "lop10a", ho_ten: "Nguyễn Văn An" },
    { ma_hs: "hs002", ma_lop: "lop10a", ho_ten: "Trần Thị Bình" },
    { ma_hs: "hs003", ma_lop: "lop10a", ho_ten: "Lê Hoàng Cường" },
    { ma_hs: "hs004", ma_lop: "lop10a", ho_ten: "Phạm Minh Đức" },
    { ma_hs: "hs005", ma_lop: "lop10a", ho_ten: "Đặng Thu Hà" },
  ],
  baiHoc: [
    { ma_bai: "pt2", tieu_de: "Phương trình bậc hai", youtube_url: "https://www.youtube.com/watch?v=M7lc1UVf-VE" },
  ],
  baiTap: [
    { ma_bt: "luyen1", ma_bai: "pt2", tieu_de: "Luyện tập nhanh", xem_dap_an: "sau_moi_cau", so_lan_toi_da: 0 },
    { ma_bt: "kt15", ma_bai: "pt2", tieu_de: "Kiểm tra 15 phút", xem_dap_an: "sau_khi_nop", so_lan_toi_da: 1 },
    { ma_bt: "venha", ma_bai: "pt2", tieu_de: "Bài về nhà", xem_dap_an: "khong", so_lan_toi_da: 2 },
  ],
  cauHoi: [
    { ma_bt: "luyen1", thu_tu: 1, noi_dung: "Phương trình x² − 5x + 6 = 0 có nghiệm là?", A: "1 và 6", B: "2 và 3", C: "−2 và −3", D: "Vô nghiệm", dap_an: "B" },
    { ma_bt: "luyen1", thu_tu: 2, noi_dung: "Biệt thức Δ của ax² + bx + c = 0 là?", A: "b² − 4ac", B: "b² + 4ac", C: "4ac − b²", D: "", dap_an: "A" },
    { ma_bt: "luyen1", thu_tu: 3, noi_dung: "Nếu Δ < 0 thì phương trình…", A: "Có 2 nghiệm phân biệt", B: "Có nghiệm kép", C: "Vô nghiệm (trong ℝ)", D: "", dap_an: "C" },
    { ma_bt: "kt15", thu_tu: 1, noi_dung: "x² − 4 = 0 có nghiệm là?", A: "x = 2", B: "x = ±2", C: "x = 4", D: "x = ±4", dap_an: "B" },
    { ma_bt: "kt15", thu_tu: 2, noi_dung: "Tổng hai nghiệm của x² − 7x + 10 = 0 bằng?", A: "7", B: "−7", C: "10", D: "−10", dap_an: "A" },
    { ma_bt: "kt15", thu_tu: 3, noi_dung: "Tích hai nghiệm của x² − 7x + 10 = 0 bằng?", A: "−10", B: "7", C: "10", D: "−7", dap_an: "C" },
    { ma_bt: "venha", thu_tu: 1, noi_dung: "Phương trình x² + 1 = 0 có bao nhiêu nghiệm thực?", A: "0", B: "1", C: "2", D: "", dap_an: "A" },
    { ma_bt: "venha", thu_tu: 2, noi_dung: "x² − 2x + 1 = 0 có nghiệm là?", A: "x = 1 (nghiệm kép)", B: "x = −1", C: "x = 1 và x = 2", D: "", dap_an: "A" },
  ],
  buoiHoc: [{ ma_buoi: "demo01", ma_lop: "lop10a", ngay: "2026-12-07", ma_bai: "pt2" }],
};
```

- [ ] **Step 5: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/repo/fake-repo.test.ts`
Expected: PASS — 3 test.

- [ ] **Step 6: Commit**

```bash
git add src/lib/repo/repo.ts src/lib/repo/fake-repo.ts src/lib/repo/fake-repo.test.ts src/lib/repo/demo-data.ts
git commit -m "feat: add Repo interface, in-memory FakeRepo and demo data" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Nghiệp vụ học sinh (service)

**Files:**
- Create: `src/lib/student/service.ts`
- Test: `src/lib/student/service.test.ts`

- [ ] **Step 1: Viết test thất bại**

```ts
import { beforeEach, describe, expect, it } from "vitest";
import type { CauHoi, Option } from "@/lib/domain/types";
import { FakeRepo } from "@/lib/repo/fake-repo";
import {
  checkAnswer,
  checkIn,
  getExerciseForStudent,
  getSessionStatus,
  getSessionView,
  submit,
} from "./service";

const NOW = new Date("2026-12-07T12:00:00Z");
const NOW_VN = "2026-12-07T19:00:00.000+07:00";

function q(ma_bt: string, thu_tu: number, dap_an: Option): CauHoi {
  return { ma_bt, thu_tu, noi_dung: `Câu ${thu_tu} của ${ma_bt}`, A: "a", B: "b", C: "c", D: dap_an === "D" ? "d" : "", dap_an };
}

let repo: FakeRepo;

beforeEach(() => {
  repo = new FakeRepo({
    lop: [
      { ma_lop: "l1", ten_lop: "Lớp 10A" },
      { ma_lop: "l2", ten_lop: "Lớp 11B" },
    ],
    hocSinh: [
      { ma_hs: "h1", ma_lop: "l1", ho_ten: "Trần Bình" },
      { ma_hs: "h2", ma_lop: "l1", ho_ten: "An Nguyễn" },
      { ma_hs: "h9", ma_lop: "l2", ho_ten: "Người Lớp Khác" },
    ],
    baiHoc: [
      { ma_bai: "b1", tieu_de: "Phương trình", youtube_url: "https://youtu.be/M7lc1UVf-VE" },
      { ma_bai: "b2", tieu_de: "Bài khác", youtube_url: "" },
    ],
    baiTap: [
      { ma_bt: "t1", ma_bai: "b1", tieu_de: "Luyện tập", xem_dap_an: "sau_moi_cau", so_lan_toi_da: 0 },
      { ma_bt: "t2", ma_bai: "b1", tieu_de: "Kiểm tra", xem_dap_an: "sau_khi_nop", so_lan_toi_da: 1 },
      { ma_bt: "t3", ma_bai: "b1", tieu_de: "Bí mật", xem_dap_an: "khong", so_lan_toi_da: 2 },
      { ma_bt: "tx", ma_bai: "b2", tieu_de: "Của bài khác", xem_dap_an: "khong", so_lan_toi_da: 0 },
    ],
    cauHoi: [q("t1", 1, "A"), q("t1", 2, "B"), q("t2", 2, "C"), q("t2", 1, "A"), q("t3", 1, "D"), q("tx", 1, "A")],
    buoiHoc: [{ ma_buoi: "s1", ma_lop: "l1", ngay: "2026-12-07", ma_bai: "b1" }],
  });
});

describe("getSessionView", () => {
  it("trả lớp, học sinh của lớp (sắp theo tên), video, bài tập kèm số câu", async () => {
    const view = await getSessionView(repo, "s1");
    expect(view.lop.ten_lop).toBe("Lớp 10A");
    expect(view.hocSinh).toEqual([
      { ma_hs: "h2", ho_ten: "An Nguyễn" },
      { ma_hs: "h1", ho_ten: "Trần Bình" },
    ]);
    expect(view.youtubeId).toBe("M7lc1UVf-VE");
    expect(view.baiTap.map((t) => [t.ma_bt, t.so_cau])).toEqual([
      ["t1", 2],
      ["t2", 2],
      ["t3", 1],
    ]);
    expect(JSON.stringify(view)).not.toContain(`"dap_an"`);
  });

  it("buổi không tồn tại -> 404", async () => {
    await expect(getSessionView(repo, "khong-co")).rejects.toMatchObject({ status: 404 });
  });
});

describe("checkIn", () => {
  it("thêm dòng điểm danh với giờ Việt Nam", async () => {
    const r = await checkIn(repo, { ma_buoi: "s1", ma_hs: "h1" }, NOW);
    expect(r).toEqual({ thoi_gian: NOW_VN });
    expect(await repo.list("diemDanh")).toEqual([
      { thoi_gian: NOW_VN, ma_buoi: "s1", ngay: "2026-12-07", ma_lop: "l1", ma_hs: "h1", ho_ten: "Trần Bình", nguon: "hoc_sinh" },
    ]);
  });

  it("học sinh lớp khác -> 400", async () => {
    await expect(checkIn(repo, { ma_buoi: "s1", ma_hs: "h9" }, NOW)).rejects.toMatchObject({ status: 400 });
  });
});

describe("getExerciseForStudent", () => {
  it("câu hỏi theo thứ tự, không lộ đáp án, đếm lượt", async () => {
    const ex = await getExerciseForStudent(repo, { ma_buoi: "s1", ma_bt: "t2", ma_hs: "h1" });
    expect(ex.questions.map((x) => x.thu_tu)).toEqual([1, 2]);
    expect(ex.questions[0].options.map((o) => o.key)).toEqual(["A", "B", "C"]);
    expect(JSON.stringify(ex)).not.toContain(`"dap_an"`);
    expect(ex).toMatchObject({ da_lam: 0, con_lai: 1, lan_gan_nhat: null });
  });

  it("bài tập không thuộc buổi -> 404", async () => {
    await expect(getExerciseForStudent(repo, { ma_buoi: "s1", ma_bt: "tx", ma_hs: "h1" })).rejects.toMatchObject({ status: 404 });
  });

  it("lần gần nhất tôn trọng chế độ xem đáp án", async () => {
    await submit(repo, { ma_buoi: "s1", ma_bt: "t3", ma_hs: "h1", tra_loi: { "1": "D" } }, NOW);
    const ex = await getExerciseForStudent(repo, { ma_buoi: "s1", ma_bt: "t3", ma_hs: "h1" });
    expect(ex.lan_gan_nhat).toMatchObject({ lan_thu: 1, diem: 10, review: null });
    expect(ex.con_lai).toBe(1);
  });
});

describe("checkAnswer", () => {
  it("chế độ sau_moi_cau trả đúng/sai + đáp án của câu đó", async () => {
    expect(await checkAnswer(repo, { ma_buoi: "s1", ma_bt: "t1", thu_tu: 2, chon: "A" })).toEqual({ dung: false, dap_an: "B" });
  });

  it("chế độ khác -> 403", async () => {
    await expect(checkAnswer(repo, { ma_buoi: "s1", ma_bt: "t2", thu_tu: 1, chon: "A" })).rejects.toMatchObject({ status: 403 });
  });

  it("câu không tồn tại -> 404", async () => {
    await expect(checkAnswer(repo, { ma_buoi: "s1", ma_bt: "t1", thu_tu: 9, chon: "A" })).rejects.toMatchObject({ status: 404 });
  });
});

describe("submit", () => {
  it("chấm ở server, lưu kết quả, trả review khi được phép", async () => {
    const r = await submit(repo, { ma_buoi: "s1", ma_bt: "t2", ma_hs: "h1", tra_loi: { "1": "A", "2": "B" } }, NOW);
    expect(r).toMatchObject({ lan_thu: 1, diem: 5, so_cau_dung: 1, tong_so_cau: 2, con_lai: 0 });
    expect(r.review?.map((x) => [x.thu_tu, x.chon, x.dap_an])).toEqual([
      [1, "A", "A"],
      [2, "B", "C"],
    ]);
    const saved = await repo.list("ketQua");
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ thoi_gian: NOW_VN, ma_buoi: "s1", ma_bt: "t2", ma_hs: "h1", ho_ten: "Trần Bình", lan_thu: 1, diem: 5 });
  });

  it("hết lượt -> 409", async () => {
    await submit(repo, { ma_buoi: "s1", ma_bt: "t2", ma_hs: "h1", tra_loi: {} }, NOW);
    await expect(submit(repo, { ma_buoi: "s1", ma_bt: "t2", ma_hs: "h1", tra_loi: {} }, NOW)).rejects.toMatchObject({ status: 409 });
  });

  it("không giới hạn lượt -> con_lai null; chế độ khong -> review null", async () => {
    const r1 = await submit(repo, { ma_buoi: "s1", ma_bt: "t1", ma_hs: "h2", tra_loi: { "1": "A" } }, NOW);
    expect(r1.con_lai).toBeNull();
    const r3 = await submit(repo, { ma_buoi: "s1", ma_bt: "t3", ma_hs: "h2", tra_loi: { "1": "A" } }, NOW);
    expect(r3.review).toBeNull();
    expect(r3.diem).toBe(0);
  });

  it("học sinh lớp khác -> 400", async () => {
    await expect(submit(repo, { ma_buoi: "s1", ma_bt: "t2", ma_hs: "h9", tra_loi: {} }, NOW)).rejects.toMatchObject({ status: 400 });
  });
});

describe("getSessionStatus", () => {
  it("trạng thái mọi bài tập của buổi cho 1 học sinh", async () => {
    await submit(repo, { ma_buoi: "s1", ma_bt: "t2", ma_hs: "h1", tra_loi: { "1": "A", "2": "C" } }, NOW);
    expect(await getSessionStatus(repo, { ma_buoi: "s1", ma_hs: "h1" })).toEqual({
      t1: { da_lam: 0, con_lai: null, diem_gan_nhat: null },
      t2: { da_lam: 1, con_lai: 0, diem_gan_nhat: 10 },
      t3: { da_lam: 0, con_lai: 2, diem_gan_nhat: null },
    });
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/student/service.test.ts`
Expected: FAIL — `Failed to resolve import "./service"`.

- [ ] **Step 3: Viết `src/lib/student/service.ts`**

```ts
import { attemptsLeft, canSubmit, gradeSubmission, type Answers } from "@/lib/domain/grading";
import { buildReview, toPublicQuestion, type PublicQuestion, type ReviewItem } from "@/lib/domain/reveal";
import { toVnIso } from "@/lib/domain/time";
import type { BaiHoc, BaiTap, BuoiHoc, CauHoi, HocSinh, KetQua, Lop, Option, XemDapAn } from "@/lib/domain/types";
import { parseYoutubeId } from "@/lib/domain/youtube";
import { AppError } from "@/lib/errors";
import type { Repo } from "@/lib/repo/repo";

export interface SessionView {
  buoi: BuoiHoc;
  lop: Lop;
  baiHoc: BaiHoc;
  youtubeId: string | null;
  hocSinh: { ma_hs: string; ho_ten: string }[];
  baiTap: { ma_bt: string; tieu_de: string; so_cau: number; xem_dap_an: XemDapAn; so_lan_toi_da: number }[];
}

export interface ExerciseStatus {
  da_lam: number;
  con_lai: number | null;
  diem_gan_nhat: number | null;
}

export interface LastAttempt {
  lan_thu: number;
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  review: ReviewItem[] | null;
}

export interface ExerciseView {
  ma_bt: string;
  tieu_de: string;
  xem_dap_an: XemDapAn;
  so_lan_toi_da: number;
  questions: PublicQuestion[];
  da_lam: number;
  con_lai: number | null;
  lan_gan_nhat: LastAttempt | null;
}

export interface SubmitResult {
  lan_thu: number;
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  con_lai: number | null;
  review: ReviewItem[] | null;
}

const MSG = {
  sessionNotFound: "Link không đúng, hãy hỏi lại thầy cô.",
  sessionBroken: "Buổi học này chưa được cài đặt đầy đủ, hãy báo thầy cô.",
  studentNotInClass: "Không tìm thấy tên bạn trong lớp này.",
  exerciseNotFound: "Không tìm thấy bài tập này.",
  questionNotFound: "Không tìm thấy câu hỏi.",
  noPerQuestion: "Bài này không cho xem đáp án từng câu.",
  noQuestions: "Bài tập chưa có câu hỏi.",
  noAttemptsLeft: "Bạn đã hết lượt làm bài này.",
} as const;

async function findSession(repo: Repo, maBuoi: string): Promise<BuoiHoc> {
  const buoi = (await repo.list("buoiHoc")).find((b) => b.ma_buoi === maBuoi);
  if (!buoi) throw new AppError(404, MSG.sessionNotFound);
  return buoi;
}

async function findStudent(repo: Repo, buoi: BuoiHoc, maHs: string): Promise<HocSinh> {
  const student = (await repo.list("hocSinh")).find((h) => h.ma_hs === maHs && h.ma_lop === buoi.ma_lop);
  if (!student) throw new AppError(400, MSG.studentNotInClass);
  return student;
}

async function loadExercise(
  repo: Repo,
  maBuoi: string,
  maBt: string,
): Promise<{ buoi: BuoiHoc; baiTap: BaiTap; questions: CauHoi[] }> {
  const buoi = await findSession(repo, maBuoi);
  const [exercises, allQuestions] = await Promise.all([repo.list("baiTap"), repo.list("cauHoi")]);
  const baiTap = exercises.find((t) => t.ma_bt === maBt && t.ma_bai === buoi.ma_bai);
  if (!baiTap) throw new AppError(404, MSG.exerciseNotFound);
  const questions = allQuestions.filter((q) => q.ma_bt === maBt).sort((a, b) => a.thu_tu - b.thu_tu);
  return { buoi, baiTap, questions };
}

function attemptsOf(results: KetQua[], maBt: string, maHs: string): KetQua[] {
  return results.filter((r) => r.ma_bt === maBt && r.ma_hs === maHs);
}

function latest(attempts: KetQua[]): KetQua | null {
  return attempts.reduce<KetQua | null>((best, r) => (!best || r.lan_thu > best.lan_thu ? r : best), null);
}

export async function getSessionView(repo: Repo, maBuoi: string): Promise<SessionView> {
  const buoi = await findSession(repo, maBuoi);
  const [lops, students, lessons, exercises, questions] = await Promise.all([
    repo.list("lop"),
    repo.list("hocSinh"),
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("cauHoi"),
  ]);
  const lop = lops.find((l) => l.ma_lop === buoi.ma_lop);
  const baiHoc = lessons.find((b) => b.ma_bai === buoi.ma_bai);
  if (!lop || !baiHoc) throw new AppError(404, MSG.sessionBroken);

  return {
    buoi,
    lop,
    baiHoc,
    youtubeId: parseYoutubeId(baiHoc.youtube_url),
    hocSinh: students
      .filter((h) => h.ma_lop === lop.ma_lop)
      .map(({ ma_hs, ho_ten }) => ({ ma_hs, ho_ten }))
      .sort((a, b) => a.ho_ten.localeCompare(b.ho_ten, "vi")),
    baiTap: exercises
      .filter((t) => t.ma_bai === baiHoc.ma_bai)
      .map((t) => ({
        ma_bt: t.ma_bt,
        tieu_de: t.tieu_de,
        xem_dap_an: t.xem_dap_an,
        so_lan_toi_da: t.so_lan_toi_da,
        so_cau: questions.filter((q) => q.ma_bt === t.ma_bt).length,
      })),
  };
}

export async function checkIn(
  repo: Repo,
  input: { ma_buoi: string; ma_hs: string },
  now: Date,
): Promise<{ thoi_gian: string }> {
  const buoi = await findSession(repo, input.ma_buoi);
  const student = await findStudent(repo, buoi, input.ma_hs);
  const thoi_gian = toVnIso(now);
  await repo.append("diemDanh", {
    thoi_gian,
    ma_buoi: buoi.ma_buoi,
    ngay: buoi.ngay,
    ma_lop: buoi.ma_lop,
    ma_hs: student.ma_hs,
    ho_ten: student.ho_ten,
    nguon: "hoc_sinh",
  });
  return { thoi_gian };
}

export async function getExerciseForStudent(
  repo: Repo,
  input: { ma_buoi: string; ma_bt: string; ma_hs: string },
): Promise<ExerciseView> {
  const { buoi, baiTap, questions } = await loadExercise(repo, input.ma_buoi, input.ma_bt);
  const student = await findStudent(repo, buoi, input.ma_hs);
  const attempts = attemptsOf(await repo.list("ketQua"), baiTap.ma_bt, student.ma_hs);
  const last = latest(attempts);
  return {
    ma_bt: baiTap.ma_bt,
    tieu_de: baiTap.tieu_de,
    xem_dap_an: baiTap.xem_dap_an,
    so_lan_toi_da: baiTap.so_lan_toi_da,
    questions: questions.map(toPublicQuestion),
    da_lam: attempts.length,
    con_lai: attemptsLeft(baiTap.so_lan_toi_da, attempts.length),
    lan_gan_nhat: last
      ? {
          lan_thu: last.lan_thu,
          diem: last.diem,
          so_cau_dung: last.so_cau_dung,
          tong_so_cau: last.tong_so_cau,
          review: buildReview(baiTap.xem_dap_an, questions, last.chi_tiet),
        }
      : null,
  };
}

export async function checkAnswer(
  repo: Repo,
  input: { ma_buoi: string; ma_bt: string; thu_tu: number; chon: Option },
): Promise<{ dung: boolean; dap_an: Option }> {
  const { baiTap, questions } = await loadExercise(repo, input.ma_buoi, input.ma_bt);
  if (baiTap.xem_dap_an !== "sau_moi_cau") throw new AppError(403, MSG.noPerQuestion);
  const q = questions.find((x) => x.thu_tu === input.thu_tu);
  if (!q) throw new AppError(404, MSG.questionNotFound);
  return { dung: input.chon === q.dap_an, dap_an: q.dap_an };
}

export async function submit(
  repo: Repo,
  input: { ma_buoi: string; ma_bt: string; ma_hs: string; tra_loi: Record<string, Option | null> },
  now: Date,
): Promise<SubmitResult> {
  const { buoi, baiTap, questions } = await loadExercise(repo, input.ma_buoi, input.ma_bt);
  const student = await findStudent(repo, buoi, input.ma_hs);
  if (questions.length === 0) throw new AppError(400, MSG.noQuestions);

  const used = attemptsOf(await repo.list("ketQua"), baiTap.ma_bt, student.ma_hs).length;
  if (!canSubmit(baiTap.so_lan_toi_da, used)) throw new AppError(409, MSG.noAttemptsLeft);

  const answers: Answers = {};
  for (const [k, v] of Object.entries(input.tra_loi)) answers[Number(k)] = v;
  const graded = gradeSubmission(questions, answers);
  const lan_thu = used + 1;

  await repo.append("ketQua", {
    thoi_gian: toVnIso(now),
    ma_buoi: buoi.ma_buoi,
    ma_bt: baiTap.ma_bt,
    ma_hs: student.ma_hs,
    ho_ten: student.ho_ten,
    lan_thu,
    ...graded,
  });

  return {
    lan_thu,
    diem: graded.diem,
    so_cau_dung: graded.so_cau_dung,
    tong_so_cau: graded.tong_so_cau,
    con_lai: attemptsLeft(baiTap.so_lan_toi_da, lan_thu),
    review: buildReview(baiTap.xem_dap_an, questions, graded.chi_tiet),
  };
}

export async function getSessionStatus(
  repo: Repo,
  input: { ma_buoi: string; ma_hs: string },
): Promise<Record<string, ExerciseStatus>> {
  const buoi = await findSession(repo, input.ma_buoi);
  const [exercises, results] = await Promise.all([repo.list("baiTap"), repo.list("ketQua")]);
  const status: Record<string, ExerciseStatus> = {};
  for (const t of exercises.filter((x) => x.ma_bai === buoi.ma_bai)) {
    const attempts = attemptsOf(results, t.ma_bt, input.ma_hs);
    status[t.ma_bt] = {
      da_lam: attempts.length,
      con_lai: attemptsLeft(t.so_lan_toi_da, attempts.length),
      diem_gan_nhat: latest(attempts)?.diem ?? null,
    };
  }
  return status;
}
```

- [ ] **Step 4: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/student/service.test.ts`
Expected: PASS — 15 test.

- [ ] **Step 5: Commit**

```bash
git add src/lib/student
git commit -m "feat: student service for check-in, exercises, grading and status" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: SheetsRepo, getRepo, script seed

**Files:**
- Create: `src/lib/repo/sheets-repo.ts`, `src/lib/repo/index.ts`, `scripts/seed-sheet.ts`

`SheetsRepo` gọi mạng nên không có unit test; nó chỉ ghép các phần đã test (`rows`, `ttl-cache`, `retry`). Kiểm tra bằng typecheck ở đây và bằng seed với Sheet thật ở Task 15 (tuỳ chọn).

- [ ] **Step 1: Viết `src/lib/repo/sheets-repo.ts`**

```ts
import { auth, sheets, type sheets_v4 } from "@googleapis/sheets";
import type { Repo } from "./repo";
import { withRetry } from "./retry";
import { decodeRow, encodeRow, valuesToRecords } from "./rows";
import { headersOf, type RowTypes, TAB_KEYS, TABS, type TabKey } from "./schema";
import { TtlCache } from "./ttl-cache";

export interface SheetsConfig {
  sheetId: string;
  clientEmail: string;
  privateKey: string;
}

export function sheetsConfigFromEnv(env: NodeJS.ProcessEnv = process.env): SheetsConfig | null {
  const sheetId = env.GOOGLE_SHEET_ID?.trim();
  const clientEmail = env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = env.GOOGLE_PRIVATE_KEY;
  if (!sheetId || !clientEmail || !privateKey) return null;
  return { sheetId, clientEmail, privateKey: privateKey.replace(/\\n/g, "\n") };
}

const CONTENT_TTL_MS = 60_000;
const LOG_TTL_MS = 5_000;
const LOG_TABS: readonly TabKey[] = ["diemDanh", "ketQua"];

export class SheetsRepo implements Repo {
  private readonly api: sheets_v4.Sheets;
  private readonly sheetId: string;
  private readonly cache = new TtlCache();
  private readonly headerCache = new Map<TabKey, string[]>();

  constructor(cfg: SheetsConfig) {
    const client = new auth.GoogleAuth({
      credentials: { client_email: cfg.clientEmail, private_key: cfg.privateKey },
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    this.api = sheets({ version: "v4", auth: client });
    this.sheetId = cfg.sheetId;
  }

  private range(tab: TabKey): string {
    return `'${TABS[tab].name}'`;
  }

  private async readValues(tab: TabKey): Promise<unknown[][]> {
    const res = await withRetry(() =>
      this.api.spreadsheets.values.get({ spreadsheetId: this.sheetId, range: this.range(tab) }),
    );
    return (res.data.values ?? []) as unknown[][];
  }

  private async readHeaderRow(tab: TabKey): Promise<string[]> {
    const res = await withRetry(() =>
      this.api.spreadsheets.values.get({ spreadsheetId: this.sheetId, range: `${this.range(tab)}!1:1` }),
    );
    return (res.data.values?.[0] ?? []).map((h) => String(h ?? "").trim());
  }

  async list<K extends TabKey>(tab: K): Promise<RowTypes[K][]> {
    const ttl = LOG_TABS.includes(tab) ? LOG_TTL_MS : CONTENT_TTL_MS;
    const values = await this.cache.get(`values:${tab}`, ttl, () => this.readValues(tab));
    if (values.length > 0) this.headerCache.set(tab, values[0].map((h) => String(h ?? "").trim()));
    return valuesToRecords(values).map((rec) => decodeRow(tab, rec));
  }

  private async headers(tab: TabKey): Promise<string[]> {
    const cached = this.headerCache.get(tab);
    if (cached) return cached;
    const headers = await this.readHeaderRow(tab);
    if (headers.length === 0) {
      throw new Error(`Tab "${TABS[tab].name}" chưa có dòng tiêu đề. Hãy chạy: npm run seed`);
    }
    this.headerCache.set(tab, headers);
    return headers;
  }

  async append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void> {
    const headers = await this.headers(tab);
    await withRetry(() =>
      this.api.spreadsheets.values.append({
        spreadsheetId: this.sheetId,
        range: `${this.range(tab)}!A1`,
        valueInputOption: "RAW",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: [encodeRow(tab, row, headers)] },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
  }

  /** Tạo tab còn thiếu và ghi header cho tab trống. Trả về tên các tab vừa tạo. */
  async ensureSchema(): Promise<string[]> {
    const meta = await withRetry(() =>
      this.api.spreadsheets.get({ spreadsheetId: this.sheetId, fields: "sheets.properties.title" }),
    );
    const existing = new Set((meta.data.sheets ?? []).map((s) => s.properties?.title ?? ""));
    const missing = TAB_KEYS.filter((k) => !existing.has(TABS[k].name));
    if (missing.length > 0) {
      await withRetry(() =>
        this.api.spreadsheets.batchUpdate({
          spreadsheetId: this.sheetId,
          requestBody: { requests: missing.map((k) => ({ addSheet: { properties: { title: TABS[k].name } } })) },
        }),
      );
    }
    for (const k of TAB_KEYS) {
      if ((await this.readHeaderRow(k)).length > 0) continue;
      await withRetry(() =>
        this.api.spreadsheets.values.update({
          spreadsheetId: this.sheetId,
          range: `${this.range(k)}!A1`,
          valueInputOption: "RAW",
          requestBody: { values: [headersOf(k)] },
        }),
      );
    }
    return missing.map((k) => TABS[k].name);
  }
}
```

- [ ] **Step 2: Viết `src/lib/repo/index.ts`**

```ts
import { AppError } from "@/lib/errors";
import { DEMO_DATA } from "./demo-data";
import { FakeRepo } from "./fake-repo";
import type { Repo } from "./repo";
import { SheetsRepo, sheetsConfigFromEnv } from "./sheets-repo";

const holder = globalThis as typeof globalThis & { __tutorflowRepo?: Repo };

/**
 * Có đủ biến GOOGLE_* -> SheetsRepo.
 * Thiếu biến khi dev -> FakeRepo với dữ liệu demo (giữ qua hot-reload).
 * Thiếu biến khi production -> lỗi 503 rõ ràng.
 */
export function getRepo(): Repo {
  if (holder.__tutorflowRepo) return holder.__tutorflowRepo;
  const cfg = sheetsConfigFromEnv();
  if (cfg) {
    holder.__tutorflowRepo = new SheetsRepo(cfg);
  } else if (process.env.NODE_ENV !== "production") {
    console.warn("[tutorflow] Chưa cấu hình Google Sheet — đang chạy với dữ liệu demo trong bộ nhớ.");
    holder.__tutorflowRepo = new FakeRepo(DEMO_DATA);
  } else {
    throw new AppError(503, "Hệ thống chưa được cài đặt xong (thiếu cấu hình Google Sheet).");
  }
  return holder.__tutorflowRepo;
}
```

- [ ] **Step 3: Viết `scripts/seed-sheet.ts`**

```ts
import { DEMO_DATA } from "../src/lib/repo/demo-data";
import { SheetsRepo, sheetsConfigFromEnv } from "../src/lib/repo/sheets-repo";
import type { TabKey } from "../src/lib/repo/schema";

const CONTENT_TABS = ["lop", "hocSinh", "baiHoc", "baiTap", "cauHoi", "buoiHoc"] as const;

async function seedTab<K extends TabKey>(repo: SheetsRepo, key: K): Promise<void> {
  if ((await repo.list(key)).length > 0) {
    console.log(`- Bỏ qua "${key}": đã có dữ liệu`);
    return;
  }
  const rows = DEMO_DATA[key] ?? [];
  for (const row of rows) await repo.append(key, row);
  console.log(`- "${key}": thêm ${rows.length} dòng`);
}

async function main(): Promise<void> {
  const cfg = sheetsConfigFromEnv();
  if (!cfg) {
    console.error("Thiếu GOOGLE_SHEET_ID / GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY trong .env.local");
    process.exit(1);
  }
  const repo = new SheetsRepo(cfg);
  const created = await repo.ensureSchema();
  console.log(created.length > 0 ? `Đã tạo tab: ${created.join(", ")}` : "Sheet đã đủ các tab.");

  if (process.argv.includes("--demo")) {
    console.log("Nạp dữ liệu demo:");
    for (const key of CONTENT_TABS) await seedTab(repo, key);
    console.log("Xong. Mở /b/demo01 để thử.");
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
```

- [ ] **Step 4: Typecheck**

Run: `npm run typecheck`
Expected: không có lỗi. Nếu `auth.GoogleAuth` báo lỗi kiểu, đổi import thành `import { GoogleAuth } from "googleapis-common";` và dùng `new GoogleAuth({...})` (gói này là dependency của `@googleapis/sheets`).

- [ ] **Step 5: Seed báo lỗi thân thiện khi chưa có env**

Run: `npm run seed`
Expected: in `Thiếu GOOGLE_SHEET_ID / ...` và thoát mã 1.

- [ ] **Step 6: Commit**

```bash
git add src/lib/repo/sheets-repo.ts src/lib/repo/index.ts scripts/seed-sheet.ts
git commit -m "feat: Google Sheets repo with schema bootstrap, demo fallback and seed script" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Lớp API (zod + handle) và Route Handlers

**Files:**
- Create: `src/lib/api/http.ts`, `src/lib/student/schemas.ts`, 5 file route
- Test: `src/lib/api/http.test.ts`

- [ ] **Step 1: Viết test thất bại cho `http.ts`**

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { handle, toErrorResponse } from "./http";

afterEach(() => vi.restoreAllMocks());

describe("toErrorResponse", () => {
  it("AppError -> đúng status và thông báo", async () => {
    const res = toErrorResponse(new AppError(409, "Hết lượt"));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "Hết lượt" });
  });

  it("ZodError -> 400", () => {
    const parsed = z.object({ a: z.string() }).safeParse({});
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(toErrorResponse(parsed.error).status).toBe(400);
  });

  it("JSON hỏng (SyntaxError) -> 400", () => {
    expect(toErrorResponse(new SyntaxError("Unexpected token")).status).toBe(400);
  });

  it("lỗi lạ -> 500, không lộ chi tiết", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = toErrorResponse(new Error("secret stack"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
  });
});

describe("handle", () => {
  it("bọc kết quả thành JSON 200", async () => {
    const res = await handle(async () => ({ ok: true }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("bắt lỗi", async () => {
    const res = await handle(async () => {
      throw new AppError(404, "Không thấy");
    });
    expect(res.status).toBe(404);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận thất bại**

Run: `npx vitest run src/lib/api/http.test.ts`
Expected: FAIL — `Failed to resolve import "./http"`.

- [ ] **Step 3: Viết `src/lib/api/http.ts` và `src/lib/student/schemas.ts`**

`src/lib/api/http.ts`:

```ts
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";

export function toErrorResponse(e: unknown): NextResponse {
  if (e instanceof AppError) return NextResponse.json({ error: e.message }, { status: e.status });
  if (e instanceof ZodError || e instanceof SyntaxError) {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }
  console.error(e);
  return NextResponse.json({ error: "Hệ thống đang bận, vui lòng thử lại sau ít phút." }, { status: 500 });
}

export async function handle(fn: () => Promise<unknown>): Promise<NextResponse> {
  try {
    return NextResponse.json(await fn());
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

`src/lib/student/schemas.ts`:

```ts
import { z } from "zod";

const id = z.string().trim().min(1).max(64);
const option = z.enum(["A", "B", "C", "D"]);

export const checkInSchema = z.object({ ma_buoi: id, ma_hs: id });
export const studentQuerySchema = z.object({ ma_buoi: id, ma_hs: id });
export const checkAnswerSchema = z.object({ ma_buoi: id, thu_tu: z.number().int().positive(), chon: option });
export const submitSchema = z.object({
  ma_buoi: id,
  ma_hs: id,
  tra_loi: z.record(z.string(), option.nullable()),
});
```

- [ ] **Step 4: Chạy test, xác nhận qua**

Run: `npx vitest run src/lib/api/http.test.ts`
Expected: PASS — 6 test.

- [ ] **Step 5: Viết 5 route handler**

`src/app/api/diem-danh/route.ts`:

```ts
import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { checkInSchema } from "@/lib/student/schemas";
import { checkIn } from "@/lib/student/service";

export async function POST(req: Request) {
  return handle(async () => {
    const body = checkInSchema.parse(await req.json());
    return checkIn(getRepo(), body, new Date());
  });
}
```

`src/app/api/buoi/[maBuoi]/trang-thai/route.ts`:

```ts
import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { studentQuerySchema } from "@/lib/student/schemas";
import { getSessionStatus } from "@/lib/student/service";

export async function GET(req: Request, ctx: { params: Promise<{ maBuoi: string }> }) {
  return handle(async () => {
    const { maBuoi } = await ctx.params;
    const sp = new URL(req.url).searchParams;
    const input = studentQuerySchema.parse({ ma_buoi: maBuoi, ma_hs: sp.get("ma_hs") ?? "" });
    return getSessionStatus(getRepo(), input);
  });
}
```

`src/app/api/bai-tap/[maBt]/route.ts`:

```ts
import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { studentQuerySchema } from "@/lib/student/schemas";
import { getExerciseForStudent } from "@/lib/student/service";

export async function GET(req: Request, ctx: { params: Promise<{ maBt: string }> }) {
  return handle(async () => {
    const { maBt } = await ctx.params;
    const sp = new URL(req.url).searchParams;
    const input = studentQuerySchema.parse({ ma_buoi: sp.get("ma_buoi") ?? "", ma_hs: sp.get("ma_hs") ?? "" });
    return getExerciseForStudent(getRepo(), { ...input, ma_bt: maBt });
  });
}
```

`src/app/api/bai-tap/[maBt]/kiem-tra/route.ts`:

```ts
import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { checkAnswerSchema } from "@/lib/student/schemas";
import { checkAnswer } from "@/lib/student/service";

export async function POST(req: Request, ctx: { params: Promise<{ maBt: string }> }) {
  return handle(async () => {
    const { maBt } = await ctx.params;
    const body = checkAnswerSchema.parse(await req.json());
    return checkAnswer(getRepo(), { ...body, ma_bt: maBt });
  });
}
```

`src/app/api/bai-tap/[maBt]/nop/route.ts`:

```ts
import { handle } from "@/lib/api/http";
import { getRepo } from "@/lib/repo";
import { submitSchema } from "@/lib/student/schemas";
import { submit } from "@/lib/student/service";

export async function POST(req: Request, ctx: { params: Promise<{ maBt: string }> }) {
  return handle(async () => {
    const { maBt } = await ctx.params;
    const body = submitSchema.parse(await req.json());
    return submit(getRepo(), { ...body, ma_bt: maBt }, new Date());
  });
}
```

- [ ] **Step 6: Typecheck + toàn bộ test**

Run: `npm run typecheck && npm test`
Expected: không lỗi kiểu; tất cả test PASS.

- [ ] **Step 7: Commit**

```bash
git add src/lib/api src/lib/student/schemas.ts src/app/api
git commit -m "feat: student API routes with zod validation and error mapping" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Tiện ích phía client, layout, trang chủ

**Files:**
- Create: `src/lib/client/storage.ts`, `src/lib/client/api.ts`, `src/components/error-screen.tsx`
- Modify (ghi đè toàn bộ): `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`

- [ ] **Step 1: Viết `src/lib/client/storage.ts`**

```ts
/** localStorage an toàn: không ném lỗi khi bị chặn (chế độ riêng tư, iframe...). */
export function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* bỏ qua: chỉ là tiện ích */
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* bỏ qua */
  }
}

export const keys = {
  student: (maLop: string) => `tf:hs:${maLop}`,
  checkIn: (maBuoi: string) => `tf:dd:${maBuoi}`,
  draft: (maBuoi: string, maBt: string, maHs: string) => `tf:draft:${maBuoi}:${maBt}:${maHs}`,
};

export interface StoredCheckIn {
  ma_hs: string;
  ho_ten: string;
  thoi_gian: string;
}
```

- [ ] **Step 2: Viết `src/lib/client/api.ts`**

```ts
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** GET khi không có body, POST JSON khi có body. Lỗi luôn có thông báo tiếng Việt. */
export async function apiFetch<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res =
      body === undefined
        ? await fetch(url, { cache: "no-store" })
        : await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
  } catch {
    throw new ApiError(0, "Mất kết nối mạng. Kiểm tra mạng rồi thử lại.");
  }
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error ?? "Có lỗi xảy ra, vui lòng thử lại.";
    throw new ApiError(res.status, message);
  }
  return data as T;
}
```

- [ ] **Step 3: Viết `src/components/error-screen.tsx`**

```tsx
export function ErrorScreen({ message }: { message: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-3 px-4 text-center">
      <p className="text-4xl">😕</p>
      <p className="text-lg text-slate-700">{message}</p>
    </main>
  );
}
```

- [ ] **Step 4: Ghi đè layout, CSS, trang chủ**

`src/app/globals.css`:

```css
@import "tailwindcss";
```

`src/app/layout.tsx`:

```tsx
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "TutorFlow",
  description: "Điểm danh và làm bài tập theo buổi học",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className={`${inter.className} bg-slate-50 text-slate-900 antialiased`}>{children}</body>
    </html>
  );
}
```

`src/app/page.tsx`:

```tsx
import Link from "next/link";

export default function Home() {
  const demo = process.env.NODE_ENV !== "production" && !process.env.GOOGLE_SHEET_ID;
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-bold">TutorFlow</h1>
      <p className="text-slate-600">Mở link buổi học thầy cô gửi để điểm danh và làm bài tập.</p>
      {demo && (
        <Link href="/b/demo01" className="text-blue-700 underline">
          Mở buổi học demo
        </Link>
      )}
    </main>
  );
}
```

- [ ] **Step 5: Typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: không lỗi.

- [ ] **Step 6: Commit**

```bash
git add src/lib/client src/components src/app/layout.tsx src/app/globals.css src/app/page.tsx
git commit -m "feat: client storage/api helpers, Vietnamese layout and home page" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Trang buổi học — chọn tên, điểm danh, video, danh sách bài tập

**Files:**
- Create: `src/app/b/[maBuoi]/page.tsx`, `session-shell.tsx`, `session-client.tsx`, `name-picker.tsx`, `lesson-view.tsx` (cùng thư mục `src/app/b/[maBuoi]/`)

Vì sao tách `session-shell`: `SessionClient` đọc `localStorage` ngay khi khởi tạo state, nên phải render chỉ ở client (`next/dynamic` với `ssr: false`, chỉ dùng được trong client component) để tránh lệch hydrate.

- [ ] **Step 1: `src/app/b/[maBuoi]/page.tsx`**

```tsx
import { ErrorScreen } from "@/components/error-screen";
import { AppError } from "@/lib/errors";
import { getRepo } from "@/lib/repo";
import { getSessionView, type SessionView } from "@/lib/student/service";
import { SessionShell } from "./session-shell";

export const dynamic = "force-dynamic";

export default async function SessionPage({ params }: { params: Promise<{ maBuoi: string }> }) {
  const { maBuoi } = await params;
  let view: SessionView;
  try {
    view = await getSessionView(getRepo(), maBuoi);
  } catch (e) {
    if (e instanceof AppError) return <ErrorScreen message={e.message} />;
    console.error(e);
    return <ErrorScreen message="Hệ thống đang bận, vui lòng tải lại trang sau ít phút." />;
  }
  return <SessionShell view={view} />;
}
```

- [ ] **Step 2: `src/app/b/[maBuoi]/session-shell.tsx`**

```tsx
"use client";

import dynamic from "next/dynamic";
import type { SessionView } from "@/lib/student/service";

const SessionClient = dynamic(() => import("./session-client"), {
  ssr: false,
  loading: () => <p className="p-6 text-center text-slate-500">Đang tải…</p>,
});

export function SessionShell({ view }: { view: SessionView }) {
  return <SessionClient view={view} />;
}
```

- [ ] **Step 3: `src/app/b/[maBuoi]/session-client.tsx`**

```tsx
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
```

- [ ] **Step 4: `src/app/b/[maBuoi]/name-picker.tsx`**

```tsx
"use client";

import { useState } from "react";
import { normalizeForSearch } from "@/lib/domain/text";
import { apiFetch } from "@/lib/client/api";
import { keys, readJson, writeJson, type StoredCheckIn } from "@/lib/client/storage";
import type { SessionView } from "@/lib/student/service";

export function NamePicker({ view, onDone }: { view: SessionView; onDone: (c: StoredCheckIn) => void }) {
  const { ma_buoi } = view.buoi;
  const { ma_lop } = view.lop;
  const [remembered] = useState(() => {
    const id = readJson<string>(keys.student(ma_lop));
    return view.hocSinh.find((h) => h.ma_hs === id) ?? null;
  });
  const [mode, setMode] = useState<"confirm" | "list">(remembered ? "confirm" : "list");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(remembered?.ma_hs ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = normalizeForSearch(query);
  const filtered = view.hocSinh.filter((h) => normalizeForSearch(h.ho_ten).includes(q));
  const selected = view.hocSinh.find((h) => h.ma_hs === selectedId) ?? null;

  async function markPresent() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const r = await apiFetch<{ thoi_gian: string }>("/api/diem-danh", { ma_buoi, ma_hs: selected.ma_hs });
      const c: StoredCheckIn = { ma_hs: selected.ma_hs, ho_ten: selected.ho_ten, thoi_gian: r.thoi_gian };
      writeJson(keys.student(ma_lop), selected.ma_hs);
      writeJson(keys.checkIn(ma_buoi), c);
      onDone(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  const presentButton = (
    <button
      type="button"
      onClick={markPresent}
      disabled={!selected || busy}
      className="w-full rounded-2xl bg-blue-600 py-4 text-lg font-semibold text-white shadow disabled:bg-slate-300"
    >
      {busy ? "Đang điểm danh…" : "✋ Có mặt"}
    </button>
  );
  const errorLine = error && (
    <p role="alert" className="text-red-600">
      {error}
    </p>
  );

  if (mode === "confirm" && remembered) {
    return (
      <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-lg">
          Bạn là <strong>{remembered.ho_ten}</strong>?
        </p>
        {presentButton}
        <button
          type="button"
          onClick={() => {
            setMode("list");
            setSelectedId(null);
          }}
          className="w-full py-2 text-slate-600 underline"
        >
          Không phải tôi
        </button>
        {errorLine}
      </section>
    );
  }

  if (view.hocSinh.length === 0) {
    return <p className="rounded-2xl bg-amber-50 p-4 text-amber-800">Lớp chưa có học sinh nào. Hãy báo thầy cô.</p>;
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold">Bạn là ai?</h2>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="🔍 Tìm tên…"
        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base"
      />
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {filtered.map((h) => (
          <li key={h.ma_hs}>
            <button
              type="button"
              onClick={() => setSelectedId(h.ma_hs)}
              className={`w-full rounded-xl border px-4 py-3 text-left text-base ${
                h.ma_hs === selectedId ? "border-blue-600 bg-blue-50 font-semibold" : "border-slate-200"
              }`}
            >
              {h.ho_ten}
            </button>
          </li>
        ))}
        {filtered.length === 0 && <li className="text-slate-500">Không thấy tên phù hợp.</li>}
      </ul>
      {presentButton}
      {errorLine}
    </section>
  );
}
```

- [ ] **Step 5: `src/app/b/[maBuoi]/lesson-view.tsx`**

```tsx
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
```

- [ ] **Step 6: Typecheck + lint**

Run: `npm run typecheck && npm run lint`
Expected: không lỗi.

- [ ] **Step 7: Commit**

```bash
git add "src/app/b"
git commit -m "feat: session page with name picker, check-in and lesson view" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 14: Trang làm bài — từng câu, kiểm tra, xem lại, nộp, kết quả

**Files:**
- Create (trong `src/app/b/[maBuoi]/bai-tap/[maBt]/`): `page.tsx`, `quiz-shell.tsx`, `quiz-client.tsx`, `question-view.tsx`, `result-view.tsx`

- [ ] **Step 1: `page.tsx` và `quiz-shell.tsx`**

`src/app/b/[maBuoi]/bai-tap/[maBt]/page.tsx`:

```tsx
import { QuizShell } from "./quiz-shell";

export default async function QuizPage({ params }: { params: Promise<{ maBuoi: string; maBt: string }> }) {
  const { maBuoi, maBt } = await params;
  return <QuizShell maBuoi={maBuoi} maBt={maBt} />;
}
```

`src/app/b/[maBuoi]/bai-tap/[maBt]/quiz-shell.tsx`:

```tsx
"use client";

import dynamic from "next/dynamic";

const QuizClient = dynamic(() => import("./quiz-client"), {
  ssr: false,
  loading: () => <p className="p-6 text-center text-slate-500">Đang tải…</p>,
});

export function QuizShell({ maBuoi, maBt }: { maBuoi: string; maBt: string }) {
  return <QuizClient maBuoi={maBuoi} maBt={maBt} />;
}
```

- [ ] **Step 2: `question-view.tsx`**

```tsx
"use client";

import type { PublicQuestion } from "@/lib/domain/reveal";
import type { Option } from "@/lib/domain/types";

export interface Feedback {
  dung: boolean;
  dap_an: Option;
}

function optionClass(key: Option, selected: Option | undefined, feedback: Feedback | undefined): string {
  if (feedback) {
    if (key === feedback.dap_an) return "border-green-600 bg-green-50";
    if (key === selected) return "border-red-600 bg-red-50";
    return "border-slate-200 bg-white opacity-60";
  }
  return key === selected ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white";
}

export function QuestionView({
  question,
  index,
  total,
  selected,
  feedback,
  onSelect,
}: {
  question: PublicQuestion;
  index: number;
  total: number;
  selected: Option | undefined;
  feedback: Feedback | undefined;
  onSelect: (o: Option) => void;
}) {
  return (
    <section className="space-y-4">
      <div>
        <p className="text-sm text-slate-500">
          Câu {index + 1}/{total}
        </p>
        <div className="mt-1 h-2 rounded-full bg-slate-200">
          <div className="h-2 rounded-full bg-blue-600 transition-all" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      </div>
      <h2 className="whitespace-pre-line text-lg font-semibold">{question.noi_dung}</h2>
      <div className="space-y-3">
        {question.options.map((o) => (
          <button
            key={o.key}
            type="button"
            disabled={Boolean(feedback)}
            onClick={() => onSelect(o.key)}
            className={`w-full rounded-2xl border-2 px-4 py-4 text-left text-base ${optionClass(o.key, selected, feedback)}`}
          >
            <span className="mr-2 font-bold">{o.key}.</span>
            {o.text}
          </button>
        ))}
      </div>
      {feedback && (
        <p role="status" className={`font-semibold ${feedback.dung ? "text-green-700" : "text-red-700"}`}>
          {feedback.dung ? "✅ Chính xác!" : `❌ Chưa đúng. Đáp án đúng là ${feedback.dap_an}.`}
        </p>
      )}
    </section>
  );
}
```

- [ ] **Step 3: `result-view.tsx`**

```tsx
"use client";

import Link from "next/link";
import type { ReviewItem } from "@/lib/domain/reveal";

export function ReviewList({ items }: { items: ReviewItem[] }) {
  return (
    <ol className="space-y-4">
      {items.map((item) => (
        <li key={item.thu_tu} className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="font-semibold">
            {item.dung ? "✅" : "❌"} Câu {item.thu_tu}:{" "}
            <span className="whitespace-pre-line font-normal">{item.noi_dung}</span>
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {item.options.map((o) => {
              const isAnswer = o.key === item.dap_an;
              const isWrongChoice = o.key === item.chon && !isAnswer;
              return (
                <li
                  key={o.key}
                  className={isAnswer ? "font-semibold text-green-700" : isWrongChoice ? "text-red-700 line-through" : "text-slate-600"}
                >
                  {o.key}. {o.text}
                  {isAnswer ? " ✓" : ""}
                  {isWrongChoice ? " (bạn chọn)" : ""}
                </li>
              );
            })}
          </ul>
          {item.chon === null && <p className="mt-1 text-sm text-amber-700">Bạn bỏ trống câu này.</p>}
        </li>
      ))}
    </ol>
  );
}

export interface ResultData {
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  review: ReviewItem[] | null;
  con_lai: number | null;
}

export function ResultView({ result, maBuoi, onRetry }: { result: ResultData; maBuoi: string; onRetry: () => void }) {
  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-sm text-slate-500">Điểm của bạn</p>
        <p className="text-5xl font-bold text-blue-700">
          {result.diem}
          <span className="text-2xl text-slate-400">/10</span>
        </p>
        <p className="mt-2 text-slate-600">
          Đúng {result.so_cau_dung}/{result.tong_so_cau} câu
        </p>
      </div>

      {result.review ? (
        <ReviewList items={result.review} />
      ) : (
        <p className="text-center text-slate-500">Bài này không hiển thị đáp án.</p>
      )}

      <div className="space-y-3">
        {result.con_lai === 0 ? (
          <p className="text-center text-slate-500">Bạn đã dùng hết lượt làm bài này.</p>
        ) : (
          <button
            type="button"
            onClick={onRetry}
            className="w-full rounded-2xl bg-blue-600 py-4 text-lg font-semibold text-white"
          >
            Làm lại{result.con_lai !== null ? ` (còn ${result.con_lai} lượt)` : ""}
          </button>
        )}
        <Link href={`/b/${maBuoi}`} className="block w-full rounded-2xl border border-slate-300 bg-white py-4 text-center text-lg">
          Về trang bài học
        </Link>
      </div>
    </section>
  );
}
```

- [ ] **Step 4: `quiz-client.tsx`**

```tsx
"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { XEM_DAP_AN_LABEL } from "@/lib/domain/labels";
import type { Option } from "@/lib/domain/types";
import { apiFetch } from "@/lib/client/api";
import { keys, readJson, removeKey, writeJson, type StoredCheckIn } from "@/lib/client/storage";
import type { ExerciseView, SubmitResult } from "@/lib/student/service";
import { type Feedback, QuestionView } from "./question-view";
import { ResultView } from "./result-view";

interface Draft {
  index: number;
  answers: Record<number, Option>;
  checked: Record<number, Feedback>;
}

const EMPTY_DRAFT: Draft = { index: 0, answers: {}, checked: {} };
type Phase = "intro" | "doing" | "review" | "submitting" | "result";

const primaryBtn = "w-full rounded-2xl bg-blue-600 py-4 text-lg font-semibold text-white disabled:bg-slate-300";
const secondaryBtn = "w-full rounded-2xl border border-slate-300 bg-white py-4 text-lg disabled:opacity-40";

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : "Có lỗi xảy ra, vui lòng thử lại.";
}

function Frame({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh max-w-xl space-y-6 px-4 py-6">
      {title && <h1 className="text-xl font-bold">{title}</h1>}
      {children}
    </main>
  );
}

export default function QuizClient({ maBuoi, maBt }: { maBuoi: string; maBt: string }) {
  const [checkIn] = useState(() => readJson<StoredCheckIn>(keys.checkIn(maBuoi)));
  const draftKey = checkIn ? keys.draft(maBuoi, maBt, checkIn.ma_hs) : null;
  const [draft, setDraft] = useState<Draft>(() => (draftKey ? readJson<Draft>(draftKey) : null) ?? EMPTY_DRAFT);
  const [exercise, setExercise] = useState<ExerciseView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const load = useCallback(async () => {
    if (!checkIn) return;
    try {
      const data = await apiFetch<ExerciseView>(
        `/api/bai-tap/${encodeURIComponent(maBt)}?ma_buoi=${encodeURIComponent(maBuoi)}&ma_hs=${encodeURIComponent(checkIn.ma_hs)}`,
      );
      setExercise(data);
      setLoadError(null);
    } catch (e) {
      setLoadError(messageOf(e));
    }
  }, [checkIn, maBuoi, maBt]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (draftKey) writeJson(draftKey, draft);
  }, [draftKey, draft]);

  if (!checkIn) {
    return (
      <Frame>
        <p>Bạn cần điểm danh trước khi làm bài.</p>
        <Link href={`/b/${maBuoi}`} className={`${primaryBtn} block text-center`}>
          Đi tới trang điểm danh
        </Link>
      </Frame>
    );
  }

  if (loadError) {
    return (
      <Frame>
        <p role="alert" className="text-red-600">
          {loadError}
        </p>
        <button type="button" className={secondaryBtn} onClick={() => void load()}>
          Thử lại
        </button>
      </Frame>
    );
  }

  if (!exercise) {
    return (
      <Frame>
        <p className="text-center text-slate-500">Đang tải bài tập…</p>
      </Frame>
    );
  }

  const maHs = checkIn.ma_hs;
  const questions = exercise.questions;
  const total = questions.length;
  const perQuestion = exercise.xem_dap_an === "sau_moi_cau";
  const hasDraft = Object.keys(draft.answers).length > 0;

  function goTo(index: number) {
    setActionError(null);
    setDraft((d) => ({ ...d, index }));
  }

  function retry() {
    setResult(null);
    setPhase("intro");
    void load();
  }

  async function checkCurrent(thuTu: number, chon: Option) {
    setChecking(true);
    setActionError(null);
    try {
      const fb = await apiFetch<Feedback>(`/api/bai-tap/${encodeURIComponent(maBt)}/kiem-tra`, {
        ma_buoi: maBuoi,
        thu_tu: thuTu,
        chon,
      });
      setDraft((d) => ({ ...d, checked: { ...d.checked, [thuTu]: fb } }));
    } catch (e) {
      setActionError(messageOf(e));
    } finally {
      setChecking(false);
    }
  }

  async function submitAll() {
    setPhase("submitting");
    setActionError(null);
    try {
      const r = await apiFetch<SubmitResult>(`/api/bai-tap/${encodeURIComponent(maBt)}/nop`, {
        ma_buoi: maBuoi,
        ma_hs: maHs,
        tra_loi: draft.answers,
      });
      if (draftKey) removeKey(draftKey);
      setDraft(EMPTY_DRAFT);
      setResult(r);
      setPhase("result");
    } catch (e) {
      setActionError(messageOf(e));
      setPhase(perQuestion ? "doing" : "review");
    }
  }

  if (phase === "result" && result) {
    return (
      <Frame title={exercise.tieu_de}>
        <ResultView result={result} maBuoi={maBuoi} onRetry={retry} />
      </Frame>
    );
  }

  if (total === 0) {
    return (
      <Frame title={exercise.tieu_de}>
        <p className="text-slate-500">Bài tập chưa có câu hỏi.</p>
        <Link href={`/b/${maBuoi}`} className="block text-center text-slate-600 underline">
          Về trang bài học
        </Link>
      </Frame>
    );
  }

  if (phase === "intro") {
    if (exercise.con_lai === 0 && exercise.lan_gan_nhat) {
      return (
        <Frame title={exercise.tieu_de}>
          <ResultView result={{ ...exercise.lan_gan_nhat, con_lai: 0 }} maBuoi={maBuoi} onRetry={retry} />
        </Frame>
      );
    }
    return (
      <Frame title={exercise.tieu_de}>
        <div className="space-y-2 rounded-2xl bg-white p-6 shadow-sm">
          <p>
            {total} câu · {XEM_DAP_AN_LABEL[exercise.xem_dap_an]}
          </p>
          <p>{exercise.con_lai === null ? "Không giới hạn số lần làm" : `Còn ${exercise.con_lai} lượt làm`}</p>
          {exercise.lan_gan_nhat && (
            <p>
              Lần gần nhất: <strong>{exercise.lan_gan_nhat.diem}/10</strong>
            </p>
          )}
        </div>
        <button type="button" className={primaryBtn} onClick={() => setPhase("doing")}>
          {hasDraft ? "Làm tiếp" : exercise.da_lam > 0 ? "Làm lại" : "Bắt đầu làm bài"}
        </button>
        <Link href={`/b/${maBuoi}`} className="block text-center text-slate-600 underline">
          Về trang bài học
        </Link>
      </Frame>
    );
  }

  if (phase === "submitting") {
    return (
      <Frame title={exercise.tieu_de}>
        <p className="text-center text-slate-500">Đang nộp bài…</p>
      </Frame>
    );
  }

  if (phase === "review") {
    const unanswered = questions.filter((q) => !draft.answers[q.thu_tu]).length;
    return (
      <Frame title={exercise.tieu_de}>
        <h2 className="text-lg font-semibold">Xem lại bài làm</h2>
        <div className="grid grid-cols-5 gap-2">
          {questions.map((q, i) => (
            <button
              key={q.thu_tu}
              type="button"
              onClick={() => {
                goTo(i);
                setPhase("doing");
              }}
              className={`rounded-xl py-3 font-semibold ${
                draft.answers[q.thu_tu] ? "bg-blue-600 text-white" : "border-2 border-dashed border-amber-500 text-amber-700"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        {unanswered > 0 ? (
          <p className="text-amber-700">Còn {unanswered} câu chưa làm.</p>
        ) : (
          <p className="text-green-700">Bạn đã làm hết các câu.</p>
        )}
        {actionError && (
          <p role="alert" className="text-red-600">
            {actionError}
          </p>
        )}
        <button
          type="button"
          className={primaryBtn}
          onClick={() => {
            if (unanswered === 0 || window.confirm(`Còn ${unanswered} câu chưa làm. Vẫn nộp bài?`)) void submitAll();
          }}
        >
          {actionError ? "Thử nộp lại" : "Nộp bài"}
        </button>
      </Frame>
    );
  }

  const index = Math.min(draft.index, total - 1);
  const q = questions[index];
  const selected = draft.answers[q.thu_tu];
  const feedback = perQuestion ? draft.checked[q.thu_tu] : undefined;
  const isLast = index === total - 1;

  return (
    <Frame title={exercise.tieu_de}>
      <QuestionView
        question={q}
        index={index}
        total={total}
        selected={selected}
        feedback={feedback}
        onSelect={(o) => setDraft((d) => ({ ...d, answers: { ...d.answers, [q.thu_tu]: o } }))}
      />
      {actionError && (
        <p role="alert" className="text-red-600">
          {actionError}
        </p>
      )}
      {perQuestion ? (
        !feedback ? (
          <button
            type="button"
            className={primaryBtn}
            disabled={!selected || checking}
            onClick={() => {
              if (selected) void checkCurrent(q.thu_tu, selected);
            }}
          >
            {checking ? "Đang kiểm tra…" : "Kiểm tra"}
          </button>
        ) : isLast ? (
          <button type="button" className={primaryBtn} onClick={() => void submitAll()}>
            {actionError ? "Thử nộp lại" : "Nộp bài"}
          </button>
        ) : (
          <button type="button" className={primaryBtn} onClick={() => goTo(index + 1)}>
            Câu sau ▶
          </button>
        )
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={secondaryBtn} disabled={index === 0} onClick={() => goTo(index - 1)}>
            ◀ Câu trước
          </button>
          {isLast ? (
            <button type="button" className={primaryBtn} onClick={() => setPhase("review")}>
              Xem lại ▶
            </button>
          ) : (
            <button type="button" className={primaryBtn} onClick={() => goTo(index + 1)}>
              Câu sau ▶
            </button>
          )}
        </div>
      )}
    </Frame>
  );
}
```

- [ ] **Step 5: Typecheck + lint + build**

Run: `npm run typecheck && npm run lint && npm run build`
Expected: không lỗi. Nếu ESLint báo `react-hooks/set-state-in-effect` ở `useEffect(() => { void load(); }, [load])`, đổi thành gọi trong `useEffect` một hàm async nội bộ có cờ `alive` giống `lesson-view.tsx` (setState chỉ sau `await`).

- [ ] **Step 6: Commit**

```bash
git add "src/app/b"
git commit -m "feat: one-question-at-a-time quiz with per-question check, review and results" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 15: Kiểm tra end-to-end ở chế độ demo + README

**Files:**
- Modify (ghi đè): `README.md`

- [ ] **Step 1: Chạy dev server ở chế độ demo** (không có `.env.local`)

Run: `npm run dev` (chạy nền / qua preview tool), mở `http://localhost:3000/b/demo01`.

- [ ] **Step 2: Kiểm tra thủ công theo kịch bản** (desktop và viewport điện thoại 375px)

1. `/b/demo01`: thấy "Lớp 10A - Toán · 07/12/2026", tiêu đề "Phương trình bậc hai", danh sách 5 tên; gõ "dang" → còn "Đặng Thu Hà".
2. Chọn "Nguyễn Văn An" → **Có mặt** → hiện "✅ Nguyễn Văn An đã điểm danh lúc HH:mm", video, 3 bài tập "Chưa làm".
3. Tải lại trang → vẫn ở trang bài học (không hỏi lại tên).
4. **Luyện tập nhanh** (sau mỗi câu): chọn B → **Kiểm tra** → "✅ Chính xác!"; câu 2 chọn B → "❌ … Đáp án đúng là A"; câu 3 → **Nộp bài** → điểm + danh sách xem lại + "Làm lại" (không giới hạn).
5. **Kiểm tra 15 phút** (sau khi nộp, 1 lượt): làm câu 1, sang câu 2, **◀ Câu trước** hoạt động; tải lại trang giữa chừng → "Làm tiếp" giữ đáp án; tới **Xem lại** thấy ô câu chưa làm viền cam; **Nộp bài** → xác nhận → điểm + đáp án; quay lại trang bài học → "…đ · hết lượt"; mở lại bài → hiện kết quả cũ, không có nút làm lại.
6. **Bài về nhà** (không xem đáp án, 2 lượt): nộp → chỉ hiện điểm + "Bài này không hiển thị đáp án." + "Làm lại (còn 1 lượt)".
7. Trong DevTools → Network: response `GET /api/bai-tap/kt15?...` **không** chứa `dap_an`.
8. `/b/khongco` → "Link không đúng, hãy hỏi lại thầy cô."
9. `/b/demo01/bai-tap/kt15` trong cửa sổ ẩn danh (chưa điểm danh) → "Bạn cần điểm danh trước khi làm bài."

Expected: tất cả đúng như mô tả. Lỗi nào → sửa theo superpowers:systematic-debugging trước khi đi tiếp.

- [ ] **Step 3 (tuỳ chọn, cần thông tin Google của người dùng): thử với Sheet thật**

Chỉ làm khi người dùng đã tạo service account và Sheet (README mục 2). Tạo `.env.local` theo `.env.example`, rồi:

```bash
npm run seed -- --demo
npm run dev
```

Expected: seed in `Đã tạo tab: Lớp, Học sinh, …` và `Xong. Mở /b/demo01 để thử.`; lặp lại kịch bản Step 2; tab `Điểm danh` và `Kết quả` trong Sheet có dòng mới.

- [ ] **Step 4: Ghi đè `README.md`**

````markdown
# TutorFlow

Web điểm danh + làm bài trắc nghiệm theo buổi học. Học sinh mở link buổi học → chọn tên → điểm danh → xem video → làm bài. Dữ liệu lưu trong Google Sheet. Chạy miễn phí trên Vercel.

## 1. Chạy thử ngay (chế độ demo, không cần Google)

```bash
npm install
npm run dev
```

Mở http://localhost:3000/b/demo01. Dữ liệu demo nằm trong bộ nhớ và mất khi tắt server.

## 2. Kết nối Google Sheet

1. Vào https://console.cloud.google.com → tạo project (miễn phí).
2. **APIs & Services → Library** → bật **Google Sheets API**.
3. **IAM & Admin → Service Accounts** → tạo service account → tab **Keys** → **Add key → JSON** → tải file về.
4. Tạo một Google Sheet trắng → **Share** cho email service account (dạng `…@….iam.gserviceaccount.com`) quyền **Editor**.
5. Copy `.env.example` thành `.env.local` và điền:
   - `GOOGLE_SHEET_ID`: đoạn giữa `/d/` và `/edit` trong link Sheet
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: `client_email` trong file JSON
   - `GOOGLE_PRIVATE_KEY`: `private_key` trong file JSON (giữ nguyên `\n`, đặt trong ngoặc kép)
6. Tạo các tab: `npm run seed` (thêm `-- --demo` để nạp dữ liệu mẫu).

Ở Kế hoạch 1, nội dung (lớp, học sinh, bài học, bài tập, câu hỏi, buổi học) nhập trực tiếp vào các tab của Sheet. Trang quản lý cho giáo viên có ở Kế hoạch 2.

## 3. Deploy lên Vercel

Import repo vào Vercel → **Settings → Environment Variables** → thêm 3 biến `GOOGLE_*` như trên → Deploy. Link buổi học: `https://<tên-app>.vercel.app/b/<ma_buoi>`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy local |
| `npm test` | Unit test (Vitest) |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run lint` | ESLint |
| `npm run build` | Build production |
| `npm run seed [-- --demo]` | Tạo tab trong Sheet (+ dữ liệu mẫu) |

Thiết kế: `docs/superpowers/specs/2026-12-02-tutorflow-mvp-design.md`
````

- [ ] **Step 5: Kiểm tra cuối**

Run: `npm test && npm run typecheck && npm run lint && npm run build`
Expected: tất cả qua.

- [ ] **Step 6: Commit**

```bash
git add README.md
git commit -m "docs: README with demo mode, Google Sheet setup and Vercel deploy" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Đối chiếu spec (Kế hoạch 1)

| Spec | Task |
|---|---|
| §4 ranh giới Repo / domain / service, chấm ở server | 6–11 |
| §4 cache (TTL thay vì revalidateTag — ghi chú lệch) | 7, 10 |
| §5 tab + header, đọc theo tên cột, tự tạo tab, append-only, retry | 6, 7, 10 |
| §6.1 chọn tên, tìm không dấu, nhớ tên, điểm danh | 2, 13 |
| §6.2 video + danh sách bài tập + trạng thái | 3, 9, 13 |
| §6.3 từng câu, 3 chế độ, lưu nháp localStorage | 5, 9, 14 |
| §6.4 kết quả, lượt còn lại, làm lại | 4, 9, 14 |
| §8 API học sinh + zod | 11 |
| §9 lỗi: link sai, mất mạng, hết lượt, thiếu cấu hình | 10, 11, 13, 14 |
| §10 unit test domain + service với FakeRepo | 2–9, 11 |
| §11 biến môi trường Google (phần học sinh) | 1, 10, 15 |
| §7 trang quản lý, đăng nhập giáo viên, CSV, QR | **Kế hoạch 2 & 3** |
