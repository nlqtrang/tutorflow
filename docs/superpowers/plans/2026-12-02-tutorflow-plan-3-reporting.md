# TutorFlow — Kế hoạch 3: Theo dõi (Tổng quan, Điểm danh, Kết quả, CSV, Cài đặt)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Giáo viên xem được Tổng quan buổi học, lưới điểm danh tháng (tick/bỏ tick tay), bảng kết quả + chi tiết từng câu, xuất CSV cho Excel; khi chưa cài đặt Google Sheet xong thì thấy màn hướng dẫn thay vì lỗi 500.

**Architecture:** Logic thuần mới trong `src/lib/domain/` (`attendance.ts`, `results.ts`, `csv.ts`, bổ sung `time.ts`). Nghiệp vụ báo cáo trong `src/lib/admin/reports.ts` (thuần trên `Repo`). Tick/bỏ tick qua server action `setAttendanceAction` (mẫu `guarded()`); xuất CSV qua Route Handler `GET /api/quan-ly/xuat/*` có kiểm tra quyền giáo viên. Kiểm tra cài đặt trong `src/lib/setup/diagnose.ts`, gọi ở layout `(admin)`.

**Tech Stack:** như Kế hoạch 1–2 (Next.js 16 App Router, React 19, TS strict, Tailwind 4, zod, Auth.js v5). Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-02-tutorflow-mvp-design.md` §5, §7, §8, §9, §12 (giai đoạn 3).

---

## Quy ước cho người triển khai

- **Không viết test** (yêu cầu người dùng). Kiểm tra bằng `npm run typecheck`, `npm run lint`, `npm run build` và chạy thử chế độ demo (launch config `tutorflow-dev`, cổng 3000).
- Code lõi (domain, reports, actions, route, setup) được cho đầy đủ — viết đúng như vậy. **Giao diện** mô tả bằng yêu cầu cụ thể; theo phong cách Kế hoạch 2: dùng `src/components/admin/ui.tsx` (`PageHeader`, `Notice`, `EmptyState`, `btnPrimary`, `btnSmall`, `cardClass`, `inputClass`…), `CopyButton`, tiếng Việt, chạy tốt ở 375px.
- Mẫu trang: `page.tsx` là server component → `await requireTeacherPage()` → `loadPageData(repo => …)` → nếu `!res.ok` trả `<Notice error=… />` → truyền dữ liệu plain cho `*-client.tsx`.
- Next 16: `params`/`searchParams` là `Promise`. Khi không chắc API, đọc `node_modules/next/dist/docs/`. `cacheComponents` đang tắt.
- Mỗi commit kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Chỉ `git add` file của task mình. Không push.

## Quyết định thiết kế (ghi rõ vì lệch/bổ sung spec)

1. **Bỏ tick điểm danh mà vẫn giữ log chỉ-thêm-dòng.** Spec §5 ghi "xoá khi giáo viên bỏ tick", nhưng xoá dòng phá tính chỉ-thêm và mất dấu vết. Thay vào đó:
   - Bỏ tick = **thêm dòng đánh dấu huỷ** với `nguon = "giao_vien_huy"`; tick tay = thêm dòng `nguon = "giao_vien"`.
   - Trạng thái của cặp (`ma_buoi`, `ma_hs`) = **dòng mới nhất** (theo `thoi_gian`, trùng thì dòng nằm dưới thắng): `giao_vien_huy` → vắng, còn lại → có mặt.
   - Server **luôn thêm dòng theo trạng thái mong muốn** (`co_mat: true|false`), không đọc trạng thái cũ trước khi ghi → không bị ảnh hưởng bởi cache log 5s của `SheetsRepo` trên nhiều instance; thêm dòng thừa vô hại.
   - Hệ quả chấp nhận: học sinh tự điểm danh **sau** khi giáo viên bỏ tick → lại thành có mặt (dòng mới nhất thắng).
   - Mọi chỗ đếm "có mặt" (`listSessions`, `getClassDetail`, Tổng quan, lưới) dùng chung `presentSet()`.
2. **Màn hướng dẫn cài đặt tự sửa khi được:** layout `(admin)` gọi `getSetupStatus()`:
   - Production thiếu `GOOGLE_*` → hướng dẫn đặt biến trên Vercel + Redeploy.
   - Có biến → gọi `SheetsRepo.ensureSchema()` (tự tạo tab/dòng tiêu đề còn thiếu). Lỗi 403 → "chưa share Sheet quyền Người chỉnh sửa cho `<email service account>`"; 404 → sai `GOOGLE_SHEET_ID`; lỗi key → `GOOGLE_PRIVATE_KEY` sai; API tắt → bật Google Sheets API. Lỗi tạm thời (429/5xx) **không** hiện màn hướng dẫn.
   - Kết quả OK được nhớ 10 phút (theo instance); lỗi không nhớ → bấm **Kiểm tra lại** (router.refresh) là kiểm tra lại ngay.
   - Kiểm tra chạy **sau** bước đăng nhập giáo viên (đăng nhập không phụ thuộc Google Sheet): người lạ không thấy email service account, ID Sheet hay chi tiết lỗi, và không kích hoạt được việc tự tạo tab.
   - Lỗi Google kiểu "cài đặt" phát sinh sau đó (vd. bị bỏ share) trong `loadPageData`/`runAction` → xoá cache trạng thái + thông báo thân thiện; tải lại trang sẽ ra màn hướng dẫn.
   - Chế độ demo không bao giờ hiện màn này; để xem thử có trang `/quan-ly/cai-dat?xem-thu=<loại>` (chỉ khi không phải production).
3. **Kết quả lọc theo Lớp → Buổi (hoặc "Tất cả buổi") → Bài tập.** Số lần = số dòng `Kết quả` của (`ma_bt`, `ma_hs`) **trong phạm vi buổi đã chọn**. Điểm gần nhất = lần có `lan_thu` lớn nhất (giống trang học sinh); cao nhất = `diem` lớn nhất. Học sinh đã bị xoá nhưng còn dữ liệu vẫn hiện (tên lấy từ log, ghi "(đã xoá)").
4. **CSV**: UTF-8 có BOM, phân cách `,`, xuống dòng CRLF; ngày trong CSV dạng `YYYY-MM-DD` / `YYYY-MM-DD HH:mm` (Excel không hiểu nhầm ngày/tháng); có mặt = `x`; ô chữ bắt đầu bằng `= + - @` được thêm `'` (chặn công thức). Không dùng dòng `sep=,` (làm Excel bỏ qua BOM). Hạn chế đã biết: điểm thập phân dùng dấu `.`.
5. **README** (mục giai đoạn 3 trong spec) không thuộc phạm vi lần này — để việc sau.

## Cấu trúc file

```
src/lib/domain/types.ts                 (sửa) Nguon thêm "giao_vien_huy"
src/lib/domain/time.ts                  (sửa) toVnMonth, isMonth, normalizeMonth, shiftMonth, formatVnMonth, formatVnDateTime, formatCsvDateTime
src/lib/domain/attendance.ts            (mới) presentSet, countPresentIn, countPresentFor, buildAttendanceGrid
src/lib/domain/results.ts               (mới) summarizeAttempts, formatDiem
src/lib/domain/csv.ts                   (mới) toCsv, asciiFilename
src/lib/admin/service.ts                (sửa) listSessions + getClassDetail dùng presentSet
src/lib/admin/reports.ts                (mới) getOverview, getAttendanceGrid, setAttendance, getResults, attendanceCsv, resultsCsv
src/lib/admin/schemas.ts                (sửa) setAttendanceSchema
src/app/quan-ly/actions.ts              (sửa) setAttendanceAction
src/lib/api/csv-response.ts             (mới) csvResponse
src/app/api/quan-ly/xuat/diem-danh/route.ts  (mới)
src/app/api/quan-ly/xuat/ket-qua/route.ts    (mới)
src/lib/setup/diagnose.ts               (mới) getSetupStatus, resetSetupCache, setupErrorMessage, SAMPLE_ISSUES
src/components/admin/setup-guide.tsx    (mới) nội dung hướng dẫn theo loại lỗi
src/components/admin/setup-screen.tsx   (mới) khung toàn trang + nút Kiểm tra lại
src/components/admin/reload-button.tsx  (mới) client: router.refresh()
src/components/admin/copy-text.tsx      (mới) client: CopyButton cho chuỗi cố định
src/lib/admin/page-data.ts, result.ts   (sửa) nhận diện lỗi cài đặt
src/app/quan-ly/(admin)/layout.tsx      (sửa) gọi getSetupStatus trước requireTeacherPage
src/app/quan-ly/(admin)/admin-nav.tsx   (sửa) thêm Tổng quan, Điểm danh, Kết quả, Cài đặt
src/app/quan-ly/(admin)/page.tsx        (thay) Tổng quan + overview-client.tsx
src/app/quan-ly/(admin)/diem-danh/page.tsx + attendance-client.tsx   (mới)
src/app/quan-ly/(admin)/ket-qua/page.tsx + results-client.tsx        (mới)
src/app/quan-ly/(admin)/cai-dat/page.tsx                              (mới)
```

---

## Task 1: Logic thuần (domain) + đếm có mặt theo luật mới

**Files:** Modify `src/lib/domain/types.ts`, `src/lib/domain/time.ts`, `src/lib/admin/service.ts`. Create `src/lib/domain/attendance.ts`, `src/lib/domain/results.ts`, `src/lib/domain/csv.ts`.

- [ ] **Step 1: `types.ts`** — đổi dòng `Nguon`:

```ts
/** giao_vien_huy = giáo viên bỏ tick (dòng đánh dấu huỷ, log vẫn chỉ thêm dòng). */
export type Nguon = "hoc_sinh" | "giao_vien" | "giao_vien_huy";
```

- [ ] **Step 2: thêm vào cuối `time.ts`:**

```ts
/** "YYYY-MM" theo giờ Việt Nam */
export function toVnMonth(date: Date): string {
  return toVnDate(date).slice(0, 7);
}

export function isMonth(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

/** Tham số tháng từ URL; sai/thiếu -> tháng hiện tại (giờ VN). */
export function normalizeMonth(s: string | null | undefined, now: Date): string {
  return s && isMonth(s) ? s : toVnMonth(now);
}

/** "2026-12" + 1 -> "2027-01" */
export function shiftMonth(thang: string, delta: number): string {
  const [y, m] = thang.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

/** "2026-12" -> "Tháng 12/2026" */
export function formatVnMonth(thang: string): string {
  const [y, m] = thang.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

/** ISO giờ VN -> "DD/MM/YYYY HH:mm"; chuỗi lạ giữ nguyên */
export function formatVnDateTime(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : iso;
}

/** ISO giờ VN -> "YYYY-MM-DD HH:mm" (Excel hiểu đúng, không nhầm ngày/tháng) */
export function formatCsvDateTime(iso: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso);
  return m ? `${m[1]} ${m[2]}` : iso;
}
```

- [ ] **Step 3: tạo `src/lib/domain/attendance.ts`:**

```ts
import type { DiemDanh } from "./types";

/** Nguồn của dòng "bỏ tick" do giáo viên. */
export const NGUON_HUY = "giao_vien_huy" as const;

export const attendanceKey = (ma_buoi: string, ma_hs: string) => `${ma_buoi}|${ma_hs}`;

/**
 * Log `Điểm danh` chỉ thêm dòng. Trạng thái của (buổi, học sinh) = dòng MỚI NHẤT:
 * nguon = giao_vien_huy -> vắng, còn lại -> có mặt.
 * So theo thoi_gian (ISO cùng múi giờ -> so chuỗi được); trùng thời gian thì dòng nằm dưới thắng.
 * Trả về tập khoá `ma_buoi|ma_hs` đang có mặt.
 */
export function presentSet(rows: DiemDanh[]): Set<string> {
  const latest = new Map<string, { t: string; huy: boolean }>();
  for (const r of rows) {
    const key = attendanceKey(r.ma_buoi, r.ma_hs);
    const prev = latest.get(key);
    if (!prev || r.thoi_gian >= prev.t) latest.set(key, { t: r.thoi_gian, huy: r.nguon === NGUON_HUY });
  }
  const out = new Set<string>();
  for (const [key, v] of latest) if (!v.huy) out.add(key);
  return out;
}

/** Số học sinh có mặt ở một buổi. */
export function countPresentIn(present: Set<string>, ma_buoi: string): number {
  const prefix = `${ma_buoi}|`;
  let n = 0;
  for (const k of present) if (k.startsWith(prefix)) n++;
  return n;
}

/** Số buổi một học sinh có mặt. */
export function countPresentFor(present: Set<string>, ma_hs: string): number {
  const suffix = `|${ma_hs}`;
  let n = 0;
  for (const k of present) if (k.endsWith(suffix)) n++;
  return n;
}

export interface GridSession {
  ma_buoi: string;
  ngay: string;
  tieu_de_bai: string;
}

export interface GridRow {
  ma_hs: string;
  ho_ten: string;
  /** Học sinh đã bị xoá khỏi lớp nhưng còn điểm danh trong tháng (chỉ xem, không tick được). */
  da_xoa: boolean;
  /** Cùng thứ tự với `sessions`. */
  cells: boolean[];
  tong: number;
}

export interface AttendanceGrid {
  sessions: GridSession[];
  rows: GridRow[];
  /** Số có mặt theo từng buổi, cùng thứ tự với `sessions`. */
  tong_theo_buoi: number[];
}

export function buildAttendanceGrid(input: {
  /** Buổi của lớp trong tháng, đã sắp theo ngày. */
  sessions: GridSession[];
  /** Học sinh hiện tại của lớp. */
  students: { ma_hs: string; ho_ten: string }[];
  /** Toàn bộ log điểm danh (hàm tự lọc). */
  log: DiemDanh[];
}): AttendanceGrid {
  const present = presentSet(input.log);
  const ids = new Set(input.sessions.map((s) => s.ma_buoi));
  const people = new Map<string, { ma_hs: string; ho_ten: string; da_xoa: boolean }>(
    input.students.map((s) => [s.ma_hs, { ma_hs: s.ma_hs, ho_ten: s.ho_ten, da_xoa: false }]),
  );
  for (const r of input.log) {
    if (ids.has(r.ma_buoi) && !people.has(r.ma_hs) && present.has(attendanceKey(r.ma_buoi, r.ma_hs))) {
      people.set(r.ma_hs, { ma_hs: r.ma_hs, ho_ten: r.ho_ten, da_xoa: true });
    }
  }
  const rows: GridRow[] = [...people.values()]
    .map((p) => {
      const cells = input.sessions.map((s) => present.has(attendanceKey(s.ma_buoi, p.ma_hs)));
      return { ...p, cells, tong: cells.filter(Boolean).length };
    })
    .sort((a, b) => Number(a.da_xoa) - Number(b.da_xoa) || a.ho_ten.localeCompare(b.ho_ten, "vi"));
  const tong_theo_buoi = input.sessions.map((_, j) => rows.filter((r) => r.cells[j]).length);
  return { sessions: input.sessions, rows, tong_theo_buoi };
}
```

- [ ] **Step 4: tạo `src/lib/domain/results.ts`:**

```ts
import type { KetQua } from "./types";

export interface AttemptSummary {
  so_lan: number;
  cao_nhat: KetQua | null;
  /** Lần có lan_thu lớn nhất (giống trang học sinh). */
  gan_nhat: KetQua | null;
}

export function summarizeAttempts(attempts: KetQua[]): AttemptSummary {
  let cao_nhat: KetQua | null = null;
  let gan_nhat: KetQua | null = null;
  for (const a of attempts) {
    if (!cao_nhat || a.diem > cao_nhat.diem) cao_nhat = a;
    if (!gan_nhat || a.lan_thu > gan_nhat.lan_thu || (a.lan_thu === gan_nhat.lan_thu && a.thoi_gian > gan_nhat.thoi_gian)) {
      gan_nhat = a;
    }
  }
  return { so_lan: attempts.length, cao_nhat, gan_nhat };
}

/** 6.67 -> "6,67" (kiểu Việt Nam) */
export function formatDiem(diem: number): string {
  return diem.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}
```

- [ ] **Step 5: tạo `src/lib/domain/csv.ts`:**

```ts
export type CsvCell = string | number | null | undefined;

const BOM = "﻿";

function cell(v: CsvCell): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  // Chặn Excel hiểu ô chữ là công thức (tên do người dùng nhập)
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV UTF-8 có BOM, CRLF — Excel mở đúng tiếng Việt. */
export function toCsv(rows: CsvCell[][]): string {
  return BOM + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/** "Điểm danh Lớp 10A.csv" -> "Diem-danh-Lop-10A.csv" (tên dự phòng cho trình duyệt cũ) */
export function asciiFilename(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-");
}
```

- [ ] **Step 6: `service.ts` dùng luật có mặt mới.** Thêm import `import { countPresentFor, countPresentIn, presentSet } from "@/lib/domain/attendance";`
  - Trong `getClassDetail`, sau `const lop = …`: `const present = presentSet(dd);` và đổi `so_diem_danh` thành `so_diem_danh: countPresentFor(present, h.ma_hs),`.
  - Trong `listSessions`, trước `return buoi`: `const present = presentSet(dd);` và đổi `so_co_mat` thành `so_co_mat: countPresentIn(present, b.ma_buoi),`.

- [ ] **Step 7:** `npm run typecheck && npm run lint` — sạch.
- [ ] **Step 8: Commit**

```bash
git add src/lib/domain/types.ts src/lib/domain/time.ts src/lib/domain/attendance.ts src/lib/domain/results.ts src/lib/domain/csv.ts src/lib/admin/service.ts
git commit -m "feat: attendance log rules, result summaries and CSV helpers" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Task 2: Service báo cáo + action tick điểm danh

**Files:** Create `src/lib/admin/reports.ts`. Modify `src/lib/admin/schemas.ts`, `src/app/quan-ly/actions.ts`.

- [ ] **Step 1: tạo `src/lib/admin/reports.ts`:**

```ts
import {
  type AttendanceGrid,
  buildAttendanceGrid,
  countPresentIn,
  type GridSession,
  NGUON_HUY,
  presentSet,
} from "@/lib/domain/attendance";
import type { CsvCell } from "@/lib/domain/csv";
import { summarizeAttempts } from "@/lib/domain/results";
import { formatCsvDateTime, toVnIso } from "@/lib/domain/time";
import type { CauHoi, ChiTietCau, Lop } from "@/lib/domain/types";
import { AppError } from "@/lib/errors";
import type { Repo } from "@/lib/repo/repo";

const byVi = (a: string, b: string) => a.localeCompare(b, "vi");
const sortClasses = (lops: Lop[]) => [...lops].sort((a, b) => byVi(a.ten_lop, b.ten_lop));

// ---------- Tổng quan ----------

export interface OverviewSession {
  ma_buoi: string;
  ngay: string;
  ma_lop: string;
  ten_lop: string;
  tieu_de_bai: string;
  si_so: number;
  so_co_mat: number;
  so_bai_tap: number;
  /** Số học sinh đã nộp ít nhất 1 bài trong buổi này. */
  so_da_nop: number;
}

export interface Overview {
  hom_nay: OverviewSession[];
  sap_toi: OverviewSession[];
  gan_day: OverviewSession[];
  co_lop: boolean;
}

export async function getOverview(repo: Repo, today: string): Promise<Overview> {
  const [buoi, lops, bai, bt, hs, dd, kq] = await Promise.all([
    repo.list("buoiHoc"),
    repo.list("lop"),
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
    repo.list("ketQua"),
  ]);
  const present = presentSet(dd);
  const rows: OverviewSession[] = buoi.map((b) => ({
    ma_buoi: b.ma_buoi,
    ngay: b.ngay,
    ma_lop: b.ma_lop,
    ten_lop: lops.find((l) => l.ma_lop === b.ma_lop)?.ten_lop ?? "(lớp đã xoá)",
    tieu_de_bai: bai.find((x) => x.ma_bai === b.ma_bai)?.tieu_de ?? "(bài đã xoá)",
    si_so: hs.filter((h) => h.ma_lop === b.ma_lop).length,
    so_co_mat: countPresentIn(present, b.ma_buoi),
    so_bai_tap: bt.filter((t) => t.ma_bai === b.ma_bai).length,
    so_da_nop: new Set(kq.filter((k) => k.ma_buoi === b.ma_buoi).map((k) => k.ma_hs)).size,
  }));
  const asc = (a: OverviewSession, b: OverviewSession) => a.ngay.localeCompare(b.ngay) || byVi(a.ten_lop, b.ten_lop);
  return {
    hom_nay: rows.filter((r) => r.ngay === today).sort(asc),
    sap_toi: rows.filter((r) => r.ngay > today).sort(asc).slice(0, 5),
    gan_day: rows
      .filter((r) => r.ngay < today)
      .sort((a, b) => -asc(a, b))
      .slice(0, 10),
    co_lop: lops.length > 0,
  };
}

// ---------- Lưới điểm danh tháng ----------

export interface AttendancePageData {
  lop: Lop[];
  /** "" nếu chưa có lớp nào. */
  ma_lop: string;
  ten_lop: string;
  /** YYYY-MM */
  thang: string;
  grid: AttendanceGrid | null;
}

export async function getAttendanceGrid(
  repo: Repo,
  input: { ma_lop?: string; thang: string },
): Promise<AttendancePageData> {
  const [lops, buoi, bai, hs, dd] = await Promise.all([
    repo.list("lop"),
    repo.list("buoiHoc"),
    repo.list("baiHoc"),
    repo.list("hocSinh"),
    repo.list("diemDanh"),
  ]);
  const sorted = sortClasses(lops);
  const lop = sorted.find((l) => l.ma_lop === input.ma_lop) ?? sorted[0];
  if (!lop) return { lop: [], ma_lop: "", ten_lop: "", thang: input.thang, grid: null };
  const sessions: GridSession[] = buoi
    .filter((b) => b.ma_lop === lop.ma_lop && b.ngay.startsWith(`${input.thang}-`))
    .sort((a, b) => a.ngay.localeCompare(b.ngay) || a.ma_buoi.localeCompare(b.ma_buoi))
    .map((b) => ({
      ma_buoi: b.ma_buoi,
      ngay: b.ngay,
      tieu_de_bai: bai.find((x) => x.ma_bai === b.ma_bai)?.tieu_de ?? "(bài đã xoá)",
    }));
  const grid = buildAttendanceGrid({
    sessions,
    students: hs.filter((h) => h.ma_lop === lop.ma_lop),
    log: dd,
  });
  return { lop: sorted, ma_lop: lop.ma_lop, ten_lop: lop.ten_lop, thang: input.thang, grid };
}

/**
 * Giáo viên tick (co_mat = true) / bỏ tick (false).
 * Luôn THÊM một dòng theo trạng thái mong muốn — không xoá, không đọc trạng thái cũ
 * (dòng mới nhất quyết định; dòng thừa vô hại, tránh lỗi do cache log).
 */
export async function setAttendance(
  repo: Repo,
  input: { ma_buoi: string; ma_hs: string; co_mat: boolean },
  now: Date,
): Promise<void> {
  const [buoi, hs] = await Promise.all([repo.list("buoiHoc"), repo.list("hocSinh")]);
  const b = buoi.find((x) => x.ma_buoi === input.ma_buoi);
  if (!b) throw new AppError(404, "Không tìm thấy buổi học.");
  const h = hs.find((x) => x.ma_hs === input.ma_hs && x.ma_lop === b.ma_lop);
  if (!h) throw new AppError(404, "Không tìm thấy học sinh trong lớp này.");
  await repo.append("diemDanh", {
    thoi_gian: toVnIso(now),
    ma_buoi: b.ma_buoi,
    ngay: b.ngay,
    ma_lop: b.ma_lop,
    ma_hs: h.ma_hs,
    ho_ten: h.ho_ten,
    nguon: input.co_mat ? "giao_vien" : NGUON_HUY,
  });
}

export function attendanceCsv(data: AttendancePageData): { filename: string; rows: CsvCell[][] } {
  if (!data.grid) throw new AppError(404, "Chưa có lớp nào để xuất.");
  const { sessions, rows, tong_theo_buoi } = data.grid;
  return {
    filename: `Điểm danh ${data.ten_lop} ${data.thang}.csv`,
    rows: [
      ["STT", "Họ tên", ...sessions.map((s) => s.ngay), "Tổng"],
      ...rows.map((r, i) => [
        i + 1,
        r.da_xoa ? `${r.ho_ten} (đã xoá)` : r.ho_ten,
        ...r.cells.map((c) => (c ? "x" : "")),
        r.tong,
      ]),
      ["", "Có mặt", ...tong_theo_buoi, ""],
    ],
  };
}

// ---------- Kết quả ----------

/** Giá trị `buoi` nghĩa là mọi buổi của lớp. */
export const ALL_SESSIONS = "tat-ca";

export interface ResultAttempt {
  lan_thu: number;
  thoi_gian: string;
  ma_buoi: string;
  ngay_buoi: string;
  diem: number;
  so_cau_dung: number;
  tong_so_cau: number;
  chi_tiet: ChiTietCau[];
}

export interface ResultRow {
  ma_hs: string;
  ho_ten: string;
  da_xoa: boolean;
  so_lan: number;
  cao_nhat: number | null;
  gan_nhat: number | null;
  so_cau_dung_gan_nhat: number | null;
  tong_so_cau_gan_nhat: number | null;
  /** thoi_gian của lần gần nhất */
  lan_cuoi: string | null;
  /** Sắp theo lan_thu tăng dần. */
  attempts: ResultAttempt[];
}

export interface ResultsData {
  lop: Lop[];
  ma_lop: string;
  ten_lop: string;
  buoi: { ma_buoi: string; ngay: string; tieu_de_bai: string }[];
  /** ALL_SESSIONS, mã buổi, hoặc "" nếu lớp chưa có buổi nào. */
  ma_buoi: string;
  baiTap: { ma_bt: string; ten: string }[];
  /** "" nếu không có bài tập. */
  ma_bt: string;
  ten_bt: string;
  cauHoi: CauHoi[];
  rows: ResultRow[];
  si_so: number;
  so_da_nop: number;
}

export async function getResults(
  repo: Repo,
  input: { lop?: string; buoi?: string; bt?: string },
): Promise<ResultsData> {
  const [lops, buoiAll, bai, bt, ch, hs, kq] = await Promise.all([
    repo.list("lop"),
    repo.list("buoiHoc"),
    repo.list("baiHoc"),
    repo.list("baiTap"),
    repo.list("cauHoi"),
    repo.list("hocSinh"),
    repo.list("ketQua"),
  ]);
  const sorted = sortClasses(lops);
  const lop = sorted.find((l) => l.ma_lop === input.lop) ?? sorted[0];
  const empty: ResultsData = {
    lop: sorted,
    ma_lop: lop?.ma_lop ?? "",
    ten_lop: lop?.ten_lop ?? "",
    buoi: [],
    ma_buoi: "",
    baiTap: [],
    ma_bt: "",
    ten_bt: "",
    cauHoi: [],
    rows: [],
    si_so: 0,
    so_da_nop: 0,
  };
  if (!lop) return empty;

  const tenBai = (ma_bai: string) => bai.find((x) => x.ma_bai === ma_bai)?.tieu_de ?? "(bài đã xoá)";
  const classSessions = buoiAll
    .filter((b) => b.ma_lop === lop.ma_lop)
    .sort((a, b) => b.ngay.localeCompare(a.ngay) || a.ma_buoi.localeCompare(b.ma_buoi));
  const buoiOpts = classSessions.map((b) => ({ ma_buoi: b.ma_buoi, ngay: b.ngay, tieu_de_bai: tenBai(b.ma_bai) }));
  const ma_buoi =
    input.buoi === ALL_SESSIONS
      ? ALL_SESSIONS
      : (classSessions.find((b) => b.ma_buoi === input.buoi) ?? classSessions[0])?.ma_buoi ?? "";
  const scope = ma_buoi === ALL_SESSIONS ? classSessions : classSessions.filter((b) => b.ma_buoi === ma_buoi);

  const lessonIds = new Set(scope.map((b) => b.ma_bai));
  const btOpts = bt
    .filter((t) => lessonIds.has(t.ma_bai))
    .map((t) => ({ ma_bt: t.ma_bt, ten: lessonIds.size > 1 ? `${t.tieu_de} (${tenBai(t.ma_bai)})` : t.tieu_de }));
  const chosen = btOpts.find((t) => t.ma_bt === input.bt) ?? btOpts[0];
  const students = hs.filter((h) => h.ma_lop === lop.ma_lop);
  const base = { ...empty, buoi: buoiOpts, ma_buoi, baiTap: btOpts, si_so: students.length };
  if (!chosen) return base;

  const sessionIds = new Set(scope.map((b) => b.ma_buoi));
  const ngayOf = new Map(classSessions.map((b) => [b.ma_buoi, b.ngay]));
  const results = kq.filter((k) => k.ma_bt === chosen.ma_bt && sessionIds.has(k.ma_buoi));

  const people = new Map<string, { ma_hs: string; ho_ten: string; da_xoa: boolean }>(
    students.map((h) => [h.ma_hs, { ma_hs: h.ma_hs, ho_ten: h.ho_ten, da_xoa: false }]),
  );
  for (const r of results) {
    if (!people.has(r.ma_hs)) people.set(r.ma_hs, { ma_hs: r.ma_hs, ho_ten: r.ho_ten, da_xoa: true });
  }

  const rows: ResultRow[] = [...people.values()]
    .map((p) => {
      const mine = results
        .filter((r) => r.ma_hs === p.ma_hs)
        .sort((a, b) => a.lan_thu - b.lan_thu || a.thoi_gian.localeCompare(b.thoi_gian));
      const s = summarizeAttempts(mine);
      return {
        ...p,
        so_lan: s.so_lan,
        cao_nhat: s.cao_nhat?.diem ?? null,
        gan_nhat: s.gan_nhat?.diem ?? null,
        so_cau_dung_gan_nhat: s.gan_nhat?.so_cau_dung ?? null,
        tong_so_cau_gan_nhat: s.gan_nhat?.tong_so_cau ?? null,
        lan_cuoi: s.gan_nhat?.thoi_gian ?? null,
        attempts: mine.map((r) => ({
          lan_thu: r.lan_thu,
          thoi_gian: r.thoi_gian,
          ma_buoi: r.ma_buoi,
          ngay_buoi: ngayOf.get(r.ma_buoi) ?? "",
          diem: r.diem,
          so_cau_dung: r.so_cau_dung,
          tong_so_cau: r.tong_so_cau,
          chi_tiet: r.chi_tiet,
        })),
      };
    })
    .sort((a, b) => Number(a.da_xoa) - Number(b.da_xoa) || byVi(a.ho_ten, b.ho_ten));

  return {
    ...base,
    ma_bt: chosen.ma_bt,
    ten_bt: chosen.ten,
    cauHoi: ch.filter((q) => q.ma_bt === chosen.ma_bt).sort((a, b) => a.thu_tu - b.thu_tu),
    rows,
    so_da_nop: rows.filter((r) => !r.da_xoa && r.so_lan > 0).length,
  };
}

export function resultsCsv(data: ResultsData): { filename: string; rows: CsvCell[][] } {
  if (!data.ma_bt) throw new AppError(404, "Chưa có bài tập nào để xuất.");
  const phamVi = data.ma_buoi === ALL_SESSIONS ? "tất cả buổi" : (data.buoi.find((b) => b.ma_buoi === data.ma_buoi)?.ngay ?? "");
  return {
    filename: `Kết quả ${data.ten_lop} ${data.ten_bt} ${phamVi}.csv`,
    rows: [
      ["STT", "Họ tên", "Số lần nộp", "Điểm cao nhất", "Điểm gần nhất", "Số câu đúng (lần gần nhất)", "Tổng số câu", "Nộp lần cuối"],
      ...data.rows.map((r, i) => [
        i + 1,
        r.da_xoa ? `${r.ho_ten} (đã xoá)` : r.ho_ten,
        r.so_lan,
        r.cao_nhat,
        r.gan_nhat,
        r.so_cau_dung_gan_nhat,
        r.tong_so_cau_gan_nhat,
        r.lan_cuoi ? formatCsvDateTime(r.lan_cuoi) : "Chưa nộp",
      ]),
    ],
  };
}
```

- [ ] **Step 2: `schemas.ts`** — thêm cuối file (trước các `export type`):

```ts
export const setAttendanceSchema = z.object({ ma_buoi: id, ma_hs: id, co_mat: z.boolean() });
```

- [ ] **Step 3: `actions.ts`** — thêm import `import * as reports from "@/lib/admin/reports";` và cuối file:

```ts
// Điểm danh (giáo viên tick / bỏ tick)
export async function setAttendanceAction(input: { ma_buoi: string; ma_hs: string; co_mat: boolean }) {
  return guarded(async () => {
    await reports.setAttendance(getRepo(), s.setAttendanceSchema.parse(input), new Date());
    return null;
  });
}
```

- [ ] **Step 4:** `npm run typecheck && npm run lint` sạch.
- [ ] **Step 5: Commit** `feat: reporting service and teacher attendance action` (add `src/lib/admin/reports.ts src/lib/admin/schemas.ts src/app/quan-ly/actions.ts`).

---

## Task 3: Màn hướng dẫn cài đặt

**Files:** Create `src/lib/setup/diagnose.ts`, `src/components/admin/setup-guide.tsx`, `src/components/admin/setup-screen.tsx`, `src/components/admin/reload-button.tsx`, `src/app/quan-ly/(admin)/cai-dat/page.tsx`. Modify `src/app/quan-ly/(admin)/layout.tsx`, `src/lib/admin/page-data.ts`, `src/lib/admin/result.ts`.

- [ ] **Step 1: tạo `src/lib/setup/diagnose.ts`:**

```ts
import { getRepo } from "@/lib/repo";
import { isRetryableGoogleError } from "@/lib/repo/retry";
import { SheetsRepo, sheetsConfigFromEnv } from "@/lib/repo/sheets-repo";

export const SHEET_ENV_VARS = ["GOOGLE_SHEET_ID", "GOOGLE_SERVICE_ACCOUNT_EMAIL", "GOOGLE_PRIVATE_KEY"] as const;

export type SetupIssue =
  | { kind: "missing_env"; missing: string[] }
  | { kind: "not_shared"; serviceEmail: string }
  | { kind: "sheet_not_found"; sheetId: string }
  | { kind: "api_disabled" }
  | { kind: "bad_key" }
  | { kind: "unknown"; detail: string };

export type SetupStatus = { ok: true; mode: "demo" | "sheets" } | { ok: false; issue: SetupIssue };

const OK_TTL_MS = 10 * 60_000;
const holder = globalThis as typeof globalThis & { __tutorflowSetup?: { at: number; status: SetupStatus } };

export function resetSetupCache(): void {
  holder.__tutorflowSetup = undefined;
}

function remember(status: SetupStatus): SetupStatus {
  holder.__tutorflowSetup = { at: Date.now(), status };
  return status;
}

function errorText(e: unknown): string {
  const err = e as { message?: unknown; response?: { data?: unknown } };
  let data = "";
  try {
    data = JSON.stringify(err?.response?.data ?? "");
  } catch {
    // bỏ qua
  }
  return `${String(err?.message ?? e)} ${data}`;
}

/** Lỗi Google -> việc giáo viên cần làm. null = lỗi tạm thời / không phải do cài đặt. */
export function classifyGoogleError(e: unknown, ctx: { serviceEmail: string; sheetId: string }): SetupIssue | null {
  if (typeof e !== "object" || e === null || isRetryableGoogleError(e)) return null;
  const err = e as { status?: unknown; code?: unknown; response?: { status?: unknown } };
  const status = Number(err.status ?? err.response?.status ?? err.code);
  const text = errorText(e);
  if (/has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(text)) return { kind: "api_disabled" };
  if (/invalid_grant|invalid_client|DECODER|PEM|private key|asn1|unsupported key/i.test(text)) return { kind: "bad_key" };
  if (status === 403) return { kind: "not_shared", serviceEmail: ctx.serviceEmail };
  if (status === 404) return { kind: "sheet_not_found", sheetId: ctx.sheetId };
  if (status === 400 || status === 401) return { kind: "unknown", detail: text.slice(0, 200) };
  return null;
}

/**
 * Kiểm tra cài đặt cho trang quản lý. Thiếu tab/dòng tiêu đề -> tự tạo (ensureSchema).
 * OK được nhớ 10 phút; lỗi không nhớ (bấm "Kiểm tra lại" là kiểm tra ngay).
 */
export async function getSetupStatus(): Promise<SetupStatus> {
  const cached = holder.__tutorflowSetup;
  if (cached && Date.now() - cached.at < OK_TTL_MS) return cached.status;

  const cfg = sheetsConfigFromEnv();
  if (!cfg) {
    if (process.env.NODE_ENV !== "production") return remember({ ok: true, mode: "demo" });
    return { ok: false, issue: { kind: "missing_env", missing: SHEET_ENV_VARS.filter((k) => !process.env[k]?.trim()) } };
  }
  const repo = getRepo();
  if (!(repo instanceof SheetsRepo)) return remember({ ok: true, mode: "demo" });
  try {
    await repo.ensureSchema();
    return remember({ ok: true, mode: "sheets" });
  } catch (e) {
    const issue = classifyGoogleError(e, { serviceEmail: cfg.clientEmail, sheetId: cfg.sheetId });
    console.error("[tutorflow] Kiểm tra Google Sheet lỗi:", e);
    // Lỗi tạm thời: để trang tự báo "hệ thống bận", không nhớ kết quả
    return issue ? { ok: false, issue } : { ok: true, mode: "sheets" };
  }
}

/** Dùng trong loadPageData/runAction: lỗi do cài đặt -> xoá cache + câu thông báo thân thiện. */
export function setupErrorMessage(e: unknown): string | null {
  const cfg = sheetsConfigFromEnv();
  if (!cfg) return null;
  if (!classifyGoogleError(e, { serviceEmail: cfg.clientEmail, sheetId: cfg.sheetId })) return null;
  resetSetupCache();
  return "Không truy cập được Google Sheet (có thể Sheet đã bị bỏ chia sẻ). Hãy tải lại trang để xem hướng dẫn khắc phục.";
}

/** Mẫu để xem thử màn hướng dẫn ở /quan-ly/cai-dat?xem-thu=<loại> (chỉ khi không phải production). */
export const SAMPLE_ISSUES: Record<SetupIssue["kind"], SetupIssue> = {
  missing_env: { kind: "missing_env", missing: [...SHEET_ENV_VARS] },
  not_shared: { kind: "not_shared", serviceEmail: "tutorflow@du-an-cua-ban.iam.gserviceaccount.com" },
  sheet_not_found: { kind: "sheet_not_found", sheetId: "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789" },
  api_disabled: { kind: "api_disabled" },
  bad_key: { kind: "bad_key" },
  unknown: { kind: "unknown", detail: "Ví dụ: thông báo lỗi gốc từ Google" },
};
```

- [ ] **Step 2: `src/components/admin/reload-button.tsx`** (client): nút `btnPrimary` "Kiểm tra lại"; bấm → `useTransition` + `router.refresh()`; khi đang chạy hiện "Đang kiểm tra…".

- [ ] **Step 3: `src/components/admin/setup-guide.tsx`** (server component, nhận `issue: SetupIssue`). Hiện:
  - Tiêu đề theo loại + 1 câu giải thích, rồi **danh sách bước đánh số** (chữ to, dễ đọc):
    - `missing_env` — "Chưa nối với Google Sheet". Liệt kê biến thiếu (dạng `code`). Bước: (1) Vercel → Project → **Settings → Environment Variables**; (2) thêm: `GOOGLE_SHEET_ID` = đoạn giữa `/d/` và `/edit` trong link Sheet; `GOOGLE_SERVICE_ACCOUNT_EMAIL` = `client_email` trong file JSON key; `GOOGLE_PRIVATE_KEY` = `private_key` trong file JSON (dán cả dòng `-----BEGIN PRIVATE KEY-----` … `-----END PRIVATE KEY-----`); (3) **Deployments → ⋯ → Redeploy** (biến mới chỉ có hiệu lực sau khi deploy lại); (4) bấm Kiểm tra lại.
    - `not_shared` — "Google Sheet chưa được chia sẻ cho hệ thống". Bước: (1) mở Google Sheet; (2) bấm **Chia sẻ**; (3) dán email `serviceEmail` (hiện trong ô mono + `CopyButton` label "Copy email"); (4) chọn quyền **Người chỉnh sửa**, bỏ tick "Thông báo cho mọi người", bấm **Chia sẻ/Gửi**; (5) Kiểm tra lại.
    - `sheet_not_found` — "Không tìm thấy Google Sheet". Hiện ID đang dùng; bước: kiểm tra `GOOGLE_SHEET_ID` copy đúng từ link (`https://docs.google.com/spreadsheets/d/<ID>/edit`), sửa trên Vercel, Redeploy, Kiểm tra lại.
    - `api_disabled` — "Google Sheets API chưa được bật". Bước: Google Cloud Console → đúng project của service account → **APIs & Services → Library** → tìm "Google Sheets API" → **Enable**; chờ 1–2 phút; Kiểm tra lại.
    - `bad_key` — "Khoá của tài khoản hệ thống không đúng". Bước: mở file JSON key; dán lại nguyên `private_key` vào `GOOGLE_PRIVATE_KEY` (giữ `\n` hoặc xuống dòng thật đều được); kiểm tra `GOOGLE_SERVICE_ACCOUNT_EMAIL` cùng file; Redeploy; Kiểm tra lại. Nếu mất file key: tạo key mới (IAM & Admin → Service Accounts → Keys → Add key → JSON).
    - `unknown` — "Chưa kết nối được Google Sheet"; hiện `detail` nhỏ màu xám; gợi ý kiểm tra lần lượt: biến môi trường, chia sẻ Sheet, Sheets API.
  - Dòng cuối nhỏ: "Các tab và dòng tiêu đề trong Sheet sẽ được tự tạo khi kết nối thành công. Hướng dẫn đầy đủ: README → Cài đặt Google Sheet."
  - Server component không truyền được hàm `getText` cho `CopyButton` → tạo `src/components/admin/copy-text.tsx` (`"use client"`, `export function CopyText({ text, label }: { text: string; label?: string })` → `<CopyButton getText={() => text} label={label} />`) và dùng nó trong `setup-guide.tsx`.

- [ ] **Step 4: `src/components/admin/setup-screen.tsx`** (server): trang toàn màn hình nền `bg-slate-50`, thẻ trắng `max-w-2xl` giữa màn: dòng nhỏ "TutorFlow · Cài đặt", `<SetupGuide issue={issue} />`, `<ReloadButton />`.

- [ ] **Step 5: layout `(admin)`** — ngay sau `requireTeacherPage()`:

```tsx
const setup = await getSetupStatus();
if (!setup.ok) return <SetupScreen issue={setup.issue} />;
```

- [ ] **Step 6: `page-data.ts`** — trong `catch`, trước `console.error(e)`:

```ts
const setupMsg = setupErrorMessage(e);
if (setupMsg) return { ok: false, message: setupMsg };
```

  **`result.ts`** (`runAction`) — tương tự trước `console.error(e)`: `const setupMsg = setupErrorMessage(e); if (setupMsg) return { ok: false, error: setupMsg };`. Import từ `@/lib/setup/diagnose`.

- [ ] **Step 7: `src/app/quan-ly/(admin)/cai-dat/page.tsx`** (server; `searchParams: Promise<{ "xem-thu"?: string }>`):
  - `requireTeacherPage()`; `const status = await getSetupStatus();`
  - `PageHeader` "Cài đặt".
  - Thẻ **"Kết nối dữ liệu"**: `mode === "demo"` → "Đang chạy **dữ liệu demo** trong bộ nhớ (chưa nối Google Sheet). Dữ liệu mất khi tắt máy chủ." ; `mode === "sheets"` → "✅ Đã kết nối Google Sheet." (status luôn ok ở đây vì layout đã chặn lỗi).
  - Nếu `process.env.NODE_ENV !== "production"`: thẻ **"Xem thử màn hướng dẫn cài đặt"** với các link nhỏ `?xem-thu=missing_env|not_shared|sheet_not_found|api_disabled|bad_key|unknown` (nhãn tiếng Việt ngắn). Khi `xem-thu` hợp lệ (có trong `SAMPLE_ISSUES`) → hiện `<SetupGuide issue={SAMPLE_ISSUES[k]} />` trong một thẻ viền vàng, kèm dòng "Đây là bản xem thử".
- [ ] **Step 8:** typecheck + lint. Commit `feat: friendly setup guide when Google Sheet is not ready`.

---

## Task 4: Điều hướng + trang Tổng quan

**Files:** Modify `src/app/quan-ly/(admin)/admin-nav.tsx`, replace `src/app/quan-ly/(admin)/page.tsx`, create `src/app/quan-ly/(admin)/overview-client.tsx`.

- [ ] **Step 1: `admin-nav.tsx`** — `ITEMS` thành:

```ts
const ITEMS = [
  { href: "/quan-ly", label: "Tổng quan", exact: true },
  { href: "/quan-ly/buoi-hoc", label: "Buổi học" },
  { href: "/quan-ly/diem-danh", label: "Điểm danh" },
  { href: "/quan-ly/ket-qua", label: "Kết quả" },
  { href: "/quan-ly/lop", label: "Lớp & Học sinh" },
  { href: "/quan-ly/bai-hoc", label: "Bài học & Bài tập" },
  { href: "/quan-ly/cai-dat", label: "Cài đặt" },
];
```

  và `active = item.exact ? current === item.href : current === item.href || current.startsWith(`${item.href}/`)`.

- [ ] **Step 2: `page.tsx`** (server): `requireTeacherPage()`; `loadPageData(repo => getOverview(repo, toVnDate(new Date())))`; lỗi → `Notice`; truyền `overview` + `today` cho `OverviewClient`.

- [ ] **Step 3: `overview-client.tsx`** (`"use client"`, vì `CopyButton` nhận hàm):
  - `PageHeader` "Tổng quan" + link `btnPrimary` "+ Tạo buổi học" → `/quan-ly/buoi-hoc`.
  - Nếu `!co_lop`: thẻ chào mừng "Bắt đầu trong 3 bước": 1) Tạo lớp & thêm học sinh (`/quan-ly/lop`), 2) Soạn bài học & bài tập (`/quan-ly/bai-hoc`), 3) Tạo buổi học & gửi link (`/quan-ly/buoi-hoc`). Không hiện các mục dưới.
  - Mục **"Hôm nay · DD/MM/YYYY"** (`formatVnDate(today)`): danh sách thẻ; trống → `EmptyState` "Hôm nay không có buổi học nào."
  - Mục **"Sắp tới"** (chỉ hiện khi có) và **"Gần đây"** (trống → `EmptyState` "Chưa có buổi học nào trước hôm nay.").
  - Thẻ buổi (`cardClass`): dòng đậm "`formatVnDate(ngay)` · `ten_lop`", dòng phụ `tieu_de_bai`; hai ô số lớn cạnh nhau: **Có mặt** `so_co_mat/si_so` và **Đã nộp bài** `so_da_nop/si_so` (nếu `so_bai_tap === 0` → "Không có bài tập"); nút: `CopyButton` (`${window.location.origin}/b/${ma_buoi}`), link `btnSmall` "Điểm danh" → `/quan-ly/diem-danh?lop=${ma_lop}&thang=${ngay.slice(0, 7)}`, link `btnSmall` "Kết quả" → `/quan-ly/ket-qua?lop=${ma_lop}&buoi=${ma_buoi}`.
- [ ] **Step 4:** typecheck + lint. Commit `feat: teacher overview of today's and recent sessions`.

---

## Task 5: Lưới điểm danh tháng

**Files:** Create `src/app/quan-ly/(admin)/diem-danh/page.tsx`, `src/app/quan-ly/(admin)/diem-danh/attendance-client.tsx`.

- [ ] **Step 1: `page.tsx`** (server; `searchParams: Promise<{ lop?: string; thang?: string }>`): `requireTeacherPage()`; `thang = normalizeMonth(sp.thang, new Date())`; `loadPageData(repo => getAttendanceGrid(repo, { ma_lop: sp.lop, thang }))`; truyền `data` + `currentMonth = toVnMonth(new Date())` cho client.

- [ ] **Step 2: `attendance-client.tsx`** (`"use client"`):
  - `PageHeader` "Điểm danh"; khi có lớp: nút `<a className={btnSecondary} href={`/api/quan-ly/xuat/diem-danh?lop=${ma_lop}&thang=${thang}`}>Xuất Excel</a>` (dùng `<a>`, không dùng `Link`, để trình duyệt tải file).
  - Chưa có lớp → `EmptyState` "Chưa có lớp nào." + link "Tạo lớp →".
  - Thanh chọn: `select` lớp (đổi → `router.push(`/quan-ly/diem-danh?lop=${v}&thang=${thang}`)`); điều hướng tháng: nút "‹" (`shiftMonth(thang, -1)`), nhãn `formatVnMonth(thang)` đậm, nút "›" (`+1`), nút "Tháng này" (ẩn khi `thang === currentMonth`). Không dùng `<input type="month">` (Safari không hỗ trợ).
  - Tháng không có buổi → `EmptyState` "Tháng này lớp chưa có buổi học nào." + link "Tạo buổi học →".
  - Dòng hướng dẫn nhỏ: "Bấm vào ô để điểm danh hoặc bỏ điểm danh giúp học sinh."
  - **Bảng** trong `div.overflow-x-auto` (bảng có thể rộng hơn màn hình): cột 1 "Học sinh" **dính trái** (`sticky left-0 bg-white z-10`); mỗi buổi 1 cột, tiêu đề `DD/MM` (lấy từ `ngay`) với `title={tieu_de_bai}`; cột cuối "Tổng" (`tong/sessions.length`). Dòng cuối (tfoot) "Có mặt" với `tong_theo_buoi`.
  - Ô = `<button>` ≥ 44×44px, `aria-pressed`, `aria-label={`${ho_ten} – ${DD/MM}: ${co_mat ? "có mặt" : "vắng"}`}`: có mặt → nền xanh lá, chữ "✓" trắng; vắng → nền trắng viền xám. Học sinh `da_xoa` → tên xám kèm "(đã xoá)", ô chỉ hiển thị (không phải nút).
  - **Tick lạc quan, không nhấp nháy:**

```tsx
const router = useRouter();
const [, startTransition] = useTransition();
// Ghi đè tạm: giữ đến khi dữ liệu server khác `base` (đã cập nhật) hoặc lỗi
const [overrides, setOverrides] = useState<Record<string, { value: boolean; base: boolean }>>({});
const [saving, setSaving] = useState<Set<string>>(new Set());
const [error, setError] = useState<string | null>(null);

function shown(key: string, server: boolean): boolean {
  const o = overrides[key];
  return o && o.base === server ? o.value : server;
}

function toggle(ma_buoi: string, ma_hs: string, server: boolean) {
  const key = `${ma_buoi}|${ma_hs}`;
  if (saving.has(key)) return;
  const next = !shown(key, server);
  setError(null);
  setOverrides((o) => ({ ...o, [key]: { value: next, base: server } }));
  setSaving((s) => new Set(s).add(key));
  startTransition(async () => {
    let res: ActionResult<null>;
    try {
      res = await setAttendanceAction({ ma_buoi, ma_hs, co_mat: next });
    } catch {
      res = { ok: false, error: "Không kết nối được máy chủ, vui lòng thử lại." };
    }
    setSaving((s) => {
      const n = new Set(s);
      n.delete(key);
      return n;
    });
    if (!res.ok) {
      setError(res.error);
      setOverrides((o) => {
        const rest = { ...o };
        delete rest[key];
        return rest;
      });
      return;
    }
    router.refresh();
  });
}
```

    Tổng theo học sinh / theo buổi tính lại từ giá trị `shown(...)` để số khớp ngay khi bấm. Ô đang lưu: `opacity-60`. `Notice error={error}` phía trên bảng.
  - Bên dưới: chú thích nhỏ "✓ = có mặt (học sinh tự điểm danh hoặc thầy cô tick)".
- [ ] **Step 3:** typecheck + lint. Commit `feat: monthly attendance grid with manual tick and untick`.

---

## Task 6: Bảng kết quả + chi tiết từng câu

**Files:** Create `src/app/quan-ly/(admin)/ket-qua/page.tsx`, `src/app/quan-ly/(admin)/ket-qua/results-client.tsx`.

- [ ] **Step 1: `page.tsx`** (server; `searchParams: Promise<{ lop?: string; buoi?: string; bt?: string }>`): `requireTeacherPage()`; `loadPageData(repo => getResults(repo, sp))`; truyền `data` cho client.

- [ ] **Step 2: `results-client.tsx`** (`"use client"`):
  - `PageHeader` "Kết quả"; khi `ma_bt` có: `<a className={btnSecondary} href={`/api/quan-ly/xuat/ket-qua?lop=…&buoi=…&bt=…`}>Xuất Excel</a>`.
  - Bộ lọc 3 `select` (lưới `sm:grid-cols-3`, nhãn "Lớp", "Buổi học", "Bài tập"):
    - Lớp đổi → `router.push(`?lop=${v}`)` (bỏ buổi/bài).
    - Buổi học: option đầu `ALL_SESSIONS` "Tất cả buổi", sau đó mỗi buổi "`formatVnDate(ngay)` · `tieu_de_bai`"; đổi → `?lop&buoi` (bỏ bài).
    - Bài tập: các `baiTap` (`ten`); đổi → `?lop&buoi&bt`.
    - Dùng `URLSearchParams` để dựng query; đường dẫn gốc `/quan-ly/ket-qua`.
  - Trống: chưa có lớp → `EmptyState` + link tạo lớp; lớp chưa có buổi (`buoi.length === 0`) → "Lớp này chưa có buổi học nào."; không có bài tập → "Bài học của buổi này chưa có bài tập."
  - Dòng tóm tắt: "Đã nộp **so_da_nop/si_so** học sinh".
  - **Bảng** (`overflow-x-auto`): Học sinh | Số lần | Cao nhất | Gần nhất | Nộp lần cuối | (chevron). Điểm hiển thị `formatDiem(x)`; "Gần nhất" kèm "(so_cau_dung/tong_so_cau câu)" nhỏ; thời gian `formatVnDateTime`. Học sinh **chưa nộp** (`so_lan === 0`): nền `bg-amber-50`, các cột hiện "—", cột cuối chữ "Chưa nộp" màu cam. Học sinh `da_xoa` → "(đã xoá)" xám.
  - **Bấm dòng** (cả dòng; ô tên là `<button aria-expanded>` để dùng được bàn phím) với `so_lan > 0` → mở dòng chi tiết ngay bên dưới (`<td colSpan>`); bấm lại để đóng. Chỉ mở 1 dòng một lúc.
  - **Chi tiết**:
    - Hàng nút chọn lần nộp: "Lần {lan_thu} · {formatDiem(diem)} điểm · {formatVnDateTime(thoi_gian)}" (mặc định lần cuối cùng trong `attempts`); khi phạm vi là tất cả buổi, thêm "· buổi {formatVnDate(ngay_buoi)}".
    - Danh sách câu theo `chi_tiet` (sắp theo `thu_tu`): mỗi câu một thẻ nhỏ viền xanh (đúng) / đỏ (sai): "Câu {thu_tu}: {noi_dung}" (từ `cauHoi` cùng `thu_tu`; không có → "(câu này đã bị xoá khỏi bài)"); "Em chọn: {chon}. {nội dung đáp án}" hoặc "Bỏ trống"; "{✓ Đúng | ✗ Sai}"; nếu sai: "Đáp án đúng: {dap_an}. {nội dung}".
    - Ghi chú nhỏ: "Đúng/sai được chấm lúc nộp. Nội dung câu hỏi hiển thị theo bản hiện tại."
- [ ] **Step 3:** typecheck + lint. Commit `feat: results table with per-question detail`.

---

## Task 7: Xuất CSV (Route Handler có kiểm tra quyền)

**Files:** Create `src/lib/api/csv-response.ts`, `src/app/api/quan-ly/xuat/diem-danh/route.ts`, `src/app/api/quan-ly/xuat/ket-qua/route.ts`.

- [ ] **Step 1: `src/lib/api/csv-response.ts`:**

```ts
import { asciiFilename } from "@/lib/domain/csv";

export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${asciiFilename(filename)}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
```

- [ ] **Step 2: `src/app/api/quan-ly/xuat/diem-danh/route.ts`:**

```ts
import type { NextRequest } from "next/server";
import { attendanceCsv, getAttendanceGrid } from "@/lib/admin/reports";
import { csvResponse } from "@/lib/api/csv-response";
import { toErrorResponse } from "@/lib/api/http";
import { requireTeacherAction } from "@/lib/auth/guard";
import { toCsv } from "@/lib/domain/csv";
import { normalizeMonth } from "@/lib/domain/time";
import { getRepo } from "@/lib/repo";

export async function GET(req: NextRequest) {
  try {
    await requireTeacherAction();
    const sp = req.nextUrl.searchParams;
    const data = await getAttendanceGrid(getRepo(), {
      ma_lop: sp.get("lop") ?? undefined,
      thang: normalizeMonth(sp.get("thang"), new Date()),
    });
    const { filename, rows } = attendanceCsv(data);
    return csvResponse(toCsv(rows), filename);
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 3: `src/app/api/quan-ly/xuat/ket-qua/route.ts`:**

```ts
import type { NextRequest } from "next/server";
import { getResults, resultsCsv } from "@/lib/admin/reports";
import { csvResponse } from "@/lib/api/csv-response";
import { toErrorResponse } from "@/lib/api/http";
import { requireTeacherAction } from "@/lib/auth/guard";
import { toCsv } from "@/lib/domain/csv";
import { getRepo } from "@/lib/repo";

export async function GET(req: NextRequest) {
  try {
    await requireTeacherAction();
    const sp = req.nextUrl.searchParams;
    const data = await getResults(getRepo(), {
      lop: sp.get("lop") ?? undefined,
      buoi: sp.get("buoi") ?? undefined,
      bt: sp.get("bt") ?? undefined,
    });
    const { filename, rows } = resultsCsv(data);
    return csvResponse(toCsv(rows), filename);
  } catch (e) {
    return toErrorResponse(e);
  }
}
```

- [ ] **Step 4:** typecheck + lint + build. Commit `feat: CSV export for attendance and results`.

---

## Task 8: Kiểm tra cuối (chế độ demo)

- [ ] `npm run typecheck && npm run lint && npm run build` sạch.
- [ ] Chạy `tutorflow-dev` (cổng 3000), theo kịch bản dưới; sửa lỗi phát hiện được và commit `fix: …` nếu cần.

## Kịch bản kiểm tra thủ công (chế độ demo)

1. `/quan-ly` → đăng nhập → bấm "Đăng nhập dev" → vào **Tổng quan**. Buổi `demo01` (07/12/2026) nằm ở "Sắp tới", hiện "Có mặt 0/5", "Đã nộp bài 0/5".
2. Tab khác: `/b/demo01` → chọn "Nguyễn Văn An" → Có mặt → làm `kt15` và nộp (sai 1 câu) → làm `luyen1` 2 lần. Đổi học sinh ("Không phải tôi") → "Trần Thị Bình" → Có mặt → làm `venha`.
3. Tổng quan: `demo01` → "Có mặt 2/5", "Đã nộp bài 2/5".
4. **Điểm danh** → `Lớp 10A - Toán`, bấm "›" sang Tháng 12/2026 (nếu chưa ở đó) → cột 07/12: An, Bình ✓; tổng 2. Tick Cường → ✓ ngay, tổng 3; tải lại vẫn ✓. Bỏ tick An → trống, tải lại vẫn trống (log có dòng `giao_vien_huy`). Tháng 11/2026 → "chưa có buổi học nào".
5. **Lớp & Học sinh → Lớp 10A**: cột "Đã điểm danh" khớp lưới (An 0, Bình 1, Cường 1). Buổi học: "Có mặt 2/5".
6. **Kết quả** → buổi 07/12, bài "Luyện tập nhanh": An 2 lần, cao nhất/gần nhất đúng; 4 em còn lại nền vàng "Chưa nộp". Bấm dòng An → chọn Lần 1/Lần 2 → thấy từng câu đúng/sai, đáp án đúng. Đổi bài `kt15`, `venha`; chọn "Tất cả buổi" vẫn ra đúng.
7. **Xuất Excel** ở cả hai trang: file tải về tên có tiếng Việt, mở bằng trình đọc → dòng đầu bắt đầu bằng BOM (`EF BB BF`), tiếng Việt đúng, cột ngày `2026-12-07`, ô có mặt `x`. Đăng xuất rồi mở URL xuất → 401 JSON.
8. **Cài đặt**: thấy "Đang chạy dữ liệu demo"; mở từng link "Xem thử" → mỗi loại có hướng dẫn rõ ràng, nút Copy email ở mục "chưa chia sẻ".
9. Mobile 375px: Tổng quan, lưới (cuộn ngang, cột tên dính trái), bảng kết quả đều dùng được.
