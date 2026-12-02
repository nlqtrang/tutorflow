# TutorFlow

Web điểm danh + làm bài trắc nghiệm theo buổi học. Học sinh mở link buổi học → chọn tên → điểm danh → xem video → làm bài. Dữ liệu lưu trong Google Sheet. Chạy miễn phí trên Vercel.

## 1. Chạy thử ngay (chế độ demo, không cần Google)

```bash
npm install
npm run dev
```

Mở http://localhost:3000/b/demo01 (trang học sinh) hoặc http://localhost:3000/quan-ly (trang giáo viên, vào thẳng không cần đăng nhập). Dữ liệu demo nằm trong bộ nhớ và mất khi tắt server.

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

Trang quản lý: `/quan-ly` gồm **Tổng quan**, **Buổi học**, **Điểm danh**, **Kết quả**, **Lớp & Học sinh**, **Bài học & Bài tập**, **Cài đặt** (xem mục 4).

**Mặc định đăng nhập đang TẮT (MVP):** ai mở được `/quan-ly` cũng có toàn quyền thao tác (soạn bài, điểm danh, xuất CSV…), không có nút Đăng xuất. Đừng chia sẻ link `/quan-ly` cho học sinh.

Để bật lại đăng nhập, đặt `TEACHER_AUTH_ENABLED=true` rồi cấu hình như dưới đây:

- **Local**: không cần cấu hình gì thêm. Khi chưa đặt `AUTH_GOOGLE_ID`, trang đăng nhập có nút **Đăng nhập dev** (tài khoản `giaovien@demo.local`). Nút này không bao giờ xuất hiện ở production.
- **Production** (đăng nhập bằng Google):
  1. https://console.cloud.google.com → **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
  2. **Authorized redirect URIs**: `https://<tên-app>.vercel.app/api/auth/callback/google`.
  3. Đặt biến môi trường trên Vercel:
     - `TEACHER_AUTH_ENABLED`: `true`
     - `AUTH_SECRET`: chạy `npx auth secret` hoặc dùng một chuỗi ngẫu nhiên dài
     - `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`: Client ID / Client secret vừa tạo
     - `TEACHER_EMAILS`: email giáo viên được phép quản lý, phân tách bằng dấu phẩy

## 4. Theo dõi lớp học (trang giáo viên)

- **Tổng quan** (`/quan-ly`): buổi học hôm nay, sắp tới và gần đây. Mỗi buổi hiện **Có mặt x/sĩ số**, **Đã nộp bài x/sĩ số** (số em nộp ít nhất 1 bài trong buổi), nút Copy link và lối tắt sang Điểm danh / Kết quả. Chỉ đếm học sinh hiện có của lớp nên không bao giờ vượt sĩ số.
- **Điểm danh** (`/quan-ly/diem-danh`): chọn lớp và tháng (nút ‹ ›) → lưới học sinh × các buổi học của tháng, cột **Tổng** cho từng em và dòng **Có mặt** cho từng buổi. Bấm vào ô để điểm danh giúp hoặc bỏ điểm danh.
  - Tab `Điểm danh` trong Sheet **chỉ thêm dòng, không bao giờ xoá**. Tick tay thêm một dòng `nguon = giao_vien`; bỏ tick thêm một dòng `nguon = giao_vien_huy` (dòng "huỷ").
  - Với mỗi cặp (buổi, học sinh), **dòng mới nhất quyết định**: dòng mới nhất là `giao_vien_huy` → vắng, còn lại (`hoc_sinh`, `giao_vien`) → có mặt. Vì vậy Sheet giữ đủ lịch sử ai tick/bỏ tick lúc nào.
  - Nếu học sinh tự điểm danh **sau** khi thầy cô bỏ tick thì em đó lại thành có mặt.
  - Học sinh đã bị xoá nhưng còn điểm danh trong tháng vẫn hiện (ghi "(đã xoá)", chỉ xem).
- **Kết quả** (`/quan-ly/ket-qua`): chọn lớp → buổi học (hoặc **Tất cả buổi**) → bài tập. Bảng hiện số lần nộp, điểm cao nhất, điểm gần nhất (kèm số câu đúng) và thời gian nộp lần cuối; em chưa nộp được tô vàng. Bấm vào một dòng để xem **chi tiết từng câu** của từng lần nộp: em chọn gì, đúng/sai, đáp án đúng. Đúng/sai là kết quả chấm lúc nộp; nội dung câu hỏi hiển thị theo bản hiện tại.
- **Xuất Excel**: nút ở trang Điểm danh và Kết quả tải file CSV (khi bật đăng nhập: chỉ giáo viên đã đăng nhập; hết phiên thì được đưa về trang đăng nhập).
  - Địa chỉ: `/api/quan-ly/xuat/diem-danh?lop=…&thang=YYYY-MM` và `/api/quan-ly/xuat/ket-qua?lop=…&buoi=…|tat-ca&bt=…`.
  - Định dạng: UTF-8 có BOM (Excel đọc đúng tiếng Việt), phân cách bằng **dấu phẩy**, ngày dạng `YYYY-MM-DD`, ô có mặt là `x`, điểm thập phân dùng dấu chấm (vd. `6.67`).
  - **Lưu ý dấu phẩy / chấm phẩy:** trên máy Windows đặt vùng Việt Nam (hoặc châu Âu), Excel có thể dùng `;` làm dấu phân cách, nên khi bấm đúp mở file, mỗi dòng dồn vào một cột. Cách khắc phục:
    1. Mở Excel trống → **Data → From Text/CSV** → chọn file → **File Origin: 65001: Unicode (UTF-8)**, **Delimiter: Comma** → **Load**. (Cách này cũng giữ đúng điểm `6.67`.)
    2. Hoặc mở bằng **Google Sheets** (File → Import → Upload) — luôn đọc đúng.
    3. Hoặc đổi cài đặt Windows: **Control Panel → Region → Additional settings → List separator** = `,` (ảnh hưởng mọi file CSV trên máy).
- **Cài đặt** (`/quan-ly/cai-dat`): cho biết đang dùng dữ liệu demo hay đã nối Google Sheet.
- **Màn hướng dẫn cài đặt**: khi vào trang quản lý (đã đăng nhập, nếu bật đăng nhập) mà Google Sheet chưa sẵn sàng, trang quản lý hiện hướng dẫn từng bước thay vì báo lỗi, kèm nút **Kiểm tra lại**. Các trường hợp:
  - thiếu biến `GOOGLE_*` trên production;
  - Sheet chưa share quyền **Người chỉnh sửa** cho email service account (có nút copy email);
  - sai `GOOGLE_SHEET_ID`;
  - chưa bật Google Sheets API;
  - sai `GOOGLE_PRIVATE_KEY`.

  Tab hoặc dòng tiêu đề còn thiếu được **tự tạo**, không cần chạy `npm run seed`. Khi chạy local có thể xem thử từng màn ở `/quan-ly/cai-dat?xem-thu=missing_env` (hoặc `not_shared`, `sheet_not_found`, `api_disabled`, `bad_key`, `unknown`).

## 5. Deploy lên Vercel

Import repo vào Vercel → **Settings → Environment Variables** → thêm 3 biến `GOOGLE_*` (và nếu bật đăng nhập: `TEACHER_AUTH_ENABLED=true`, các biến `AUTH_*`, `TEACHER_EMAILS` như trên) → Deploy. `GOOGLE_PRIVATE_KEY` dán nguyên chuỗi trong file JSON (có `\n` hay xuống dòng thật, có hay không ngoặc kép đều được). Link buổi học: `https://<tên-app>.vercel.app/b/<ma_buoi>`.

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
