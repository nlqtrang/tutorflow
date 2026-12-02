# TutorFlow

Web điểm danh + làm bài trắc nghiệm theo buổi học. Học sinh mở link buổi học → chọn tên → điểm danh → xem video → làm bài. Dữ liệu lưu trong Google Sheet. Chạy miễn phí trên Vercel.

## 1. Chạy thử ngay (chế độ demo, không cần Google)

```bash
npm install
npm run dev
```

Mở http://localhost:3000/b/demo01 (trang học sinh) hoặc http://localhost:3000/quan-ly (trang giáo viên, bấm "Đăng nhập dev"). Dữ liệu demo nằm trong bộ nhớ và mất khi tắt server.

## 2. Kết nối Google Sheet

1. Vào https://console.cloud.google.com → tạo project (miễn phí).
2. **APIs & Services → Library** → bật **Google Sheets API**.
3. **IAM & Admin → Service Accounts** → tạo service account → tab **Keys** → **Add key → JSON** → tải file về.
4. Tạo một Google Sheet trắng → **Share** cho email service account (dạng `…@….iam.gserviceaccount.com`) quyền **Editor**.
5. Copy `.env.example` thành `.env.local` và điền:
   - `GOOGLE_SHEET_ID`: đoạn giữa `/d/` và `/edit` trong link Sheet
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: `client_email` trong file JSON
   - `GOOGLE_PRIVATE_KEY`: `private_key` trong file JSON (giữ nguyên `\n`, đặt trong ngoặc kép)
6. Kiểm tra kết nối: `npm run check-sheet` (báo rõ lỗi sai key / chưa share / chưa bật API; thêm `-- --burst 40` để thử 40 lượt đọc cùng lúc).
7. Tạo các tab: `npm run seed` (thêm `-- --demo` để nạp dữ liệu mẫu).

Nội dung (lớp, học sinh, bài học, bài tập, câu hỏi, buổi học) được soạn trên trang `/quan-ly` — không cần mở Sheet.

## 3. Đăng nhập giáo viên

Trang quản lý: `/quan-ly` (Buổi học, Lớp & Học sinh, Bài học & Bài tập).

- **Local**: không cần cấu hình gì. Khi chưa đặt `AUTH_GOOGLE_ID`, trang đăng nhập có nút **Đăng nhập dev** (tài khoản `giaovien@demo.local`). Nút này không bao giờ xuất hiện ở production.
- **Production** (đăng nhập bằng Google):
  1. https://console.cloud.google.com → **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
  2. **Authorized redirect URIs**: `https://<tên-app>.vercel.app/api/auth/callback/google`.
  3. Đặt biến môi trường trên Vercel:
     - `AUTH_SECRET`: chạy `npx auth secret` hoặc dùng một chuỗi ngẫu nhiên dài
     - `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`: Client ID / Client secret vừa tạo
     - `TEACHER_EMAILS`: email giáo viên được phép quản lý, phân tách bằng dấu phẩy

## 4. Deploy lên Vercel

Import repo vào Vercel → **Settings → Environment Variables** → thêm 3 biến `GOOGLE_*` và các biến `AUTH_*`, `TEACHER_EMAILS` như trên → Deploy. `GOOGLE_PRIVATE_KEY` dán nguyên chuỗi trong file JSON (có `\n` hay xuống dòng thật, có hay không ngoặc kép đều được). Link buổi học: `https://<tên-app>.vercel.app/b/<ma_buoi>`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy local |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run lint` | ESLint |
| `npm run build` | Build production |
| `npm run check-sheet [-- --burst 40]` | Kiểm tra kết nối Google Sheet |
| `npm run seed [-- --demo]` | Tạo tab trong Sheet (+ dữ liệu mẫu) |

Thiết kế: `docs/superpowers/specs/2026-12-02-tutorflow-mvp-design.md`
