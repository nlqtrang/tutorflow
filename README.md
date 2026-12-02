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

Hiện tại nội dung (lớp, học sinh, bài học, bài tập, câu hỏi, buổi học) nhập trực tiếp vào các tab của Sheet. Trang quản lý cho giáo viên sẽ có ở Kế hoạch 2.

## 3. Deploy lên Vercel

Import repo vào Vercel → **Settings → Environment Variables** → thêm 3 biến `GOOGLE_*` như trên → Deploy. Link buổi học: `https://<tên-app>.vercel.app/b/<ma_buoi>`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy local |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run lint` | ESLint |
| `npm run build` | Build production |
| `npm run seed [-- --demo]` | Tạo tab trong Sheet (+ dữ liệu mẫu) |

Thiết kế: `docs/superpowers/specs/2026-12-02-tutorflow-mvp-design.md`
