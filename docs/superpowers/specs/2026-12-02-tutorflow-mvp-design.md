# TutorFlow MVP — Thiết kế

- **Ngày:** 2026-12-02
- **Trạng thái:** Đã duyệt qua brainstorming, chờ review bản viết
- **Phạm vi:** MVP (bản chạy thật đầu tiên)

## 1. Mục tiêu

Web giúp giáo viên dạy kèm:

1. Tạo **buổi học**, mỗi buổi có **1 link** gửi cho cả lớp.
2. Học sinh mở link → **chọn tên** → **tick điểm danh** → xem **video bài học** → làm **bài tập trắc nghiệm** từng câu rồi nộp.
3. Giáo viên xem **điểm danh theo tháng** và **ai làm bài, bao nhiêu điểm** — tất cả trên giao diện web, không cần mở Google Sheet.

### Ràng buộc

- **Miễn phí hoàn toàn**: hosting Vercel Hobby, Google Cloud (Sheets API + OAuth), YouTube.
- **Không dùng database truyền thống**: dữ liệu lưu trong **1 file Google Sheet**.
- Chỉ dùng công nghệ chạy được trên Vercel.
- Mọi thao tác quản lý làm trên web, thân thiện nhất có thể; Sheet chỉ là kho lưu trữ phía sau.

### Tiêu chí thành công

- Giáo viên tạo lớp, thêm học sinh, soạn bài + câu hỏi, tạo buổi học và lấy link — không chạm vào Sheet.
- Lớp 30 học sinh điểm danh + nộp bài trong cùng vài phút không mất dữ liệu.
- Giáo viên xem được lưới điểm danh tháng và bảng điểm, xuất được ra Excel.
- Đáp án đúng không bao giờ bị gửi xuống trình duyệt trước khi chế độ xem đáp án cho phép.

## 2. Ngoài phạm vi (để bản cải tiến sau)

- Học sinh đăng nhập (Gmail / mã PIN) — MVP chỉ chọn tên, **chưa siết rule**.
- Thảo luận dưới video, tài liệu (Google Drive).
- Xem đáp án sau hạn nộp, hạn nộp, giải thích đáp án, trộn câu hỏi/đáp án, giới hạn thời gian.
- Câu hỏi có hình ảnh, nhiều đáp án đúng, tự luận.
- Chấm lại điểm khi giáo viên sửa câu hỏi.
- Biểu đồ / Looker Studio.

## 3. Công nghệ

| Thành phần | Lựa chọn |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Giao diện | Tailwind CSS, thiết kế ưu tiên điện thoại cho trang học sinh |
| Lưu trữ | Google Sheets API v4 qua **service account** (`googleapis`) |
| Đăng nhập giáo viên | Auth.js (NextAuth v5), Google provider, allowlist email |
| Kiểm tra input | `zod` |
| Video | YouTube (Không công khai), nhúng qua `youtube-nocookie.com` |
| Kéo thả câu hỏi | `@dnd-kit` |
| Mã QR | thư viện QR phía client (`qrcode`) |
| Test | Vitest |
| Deploy | Vercel Hobby |

## 4. Kiến trúc

```
 Học sinh ──► /b/<ma_buoi>          (chọn tên, điểm danh, video, làm bài)
 Giáo viên ─► /quan-ly/...          (đăng nhập Google → quản lý)
                     │
        Next.js trên Vercel
          ├─ app/            trang + Route Handlers (/api/...)
          ├─ lib/domain/     logic thuần: chấm điểm, lưới điểm danh, ẩn đáp án…
          ├─ lib/repo/       interface Repo + SheetsRepo + FakeRepo (test)
          └─ lib/auth/       Auth.js + kiểm tra TEACHER_EMAILS
                     │  Sheets API (service account)
                     ▼
             1 file Google Sheet
```

### Nguyên tắc ranh giới

- **`Repo` interface** là nơi duy nhất biết về lưu trữ. Logic nghiệp vụ (`lib/domain`) và route không import `googleapis`.
- **`SheetsRepo`** cài đặt `Repo` bằng Google Sheets; **`FakeRepo`** lưu trong bộ nhớ, dùng cho test.
- **Định danh học sinh** đi qua một hàm duy nhất (`resolveStudent`) trả về `ma_hs`. MVP lấy từ tên được chọn; bản sau thay bằng Google/PIN mà không đổi phần điểm danh / nộp bài.
- **Chấm điểm luôn ở server.** Trình duyệt chỉ gửi lựa chọn; server chấm lại từ đầu khi nộp.

### Cache

- Nội dung (lớp, học sinh, bài học, bài tập, câu hỏi, buổi học) đọc qua cache Next.js với `revalidate: 60` và tag theo loại dữ liệu.
- Mọi thao tác ghi của giáo viên gọi `revalidateTag` → học sinh thấy thay đổi ngay.
- `Điểm danh` và `Kết quả` không cache khi cần số liệu chính xác (đếm số lần nộp, trang quản lý).

## 5. Mô hình dữ liệu (Google Sheet)

Web **tự tạo các tab + dòng tiêu đề** nếu Sheet trống. Cột được đọc **theo tên header**, không theo vị trí. Mã (`ma_*`) do server sinh: chuỗi ngẫu nhiên 6–8 ký tự `[a-z0-9]`.

| Tab | Cột | Kiểu ghi |
|---|---|---|
| `Lớp` | `ma_lop`, `ten_lop` | Sửa/xoá theo mã |
| `Học sinh` | `ma_hs`, `ma_lop`, `ho_ten` | Sửa/xoá theo mã |
| `Bài học` | `ma_bai`, `tieu_de`, `youtube_url` | Sửa/xoá theo mã |
| `Bài tập` | `ma_bt`, `ma_bai`, `tieu_de`, `xem_dap_an`, `so_lan_toi_da` | Sửa/xoá theo mã |
| `Câu hỏi` | `ma_bt`, `thu_tu`, `noi_dung`, `A`, `B`, `C`, `D`, `dap_an` | Ghi lại toàn bộ theo `ma_bt` |
| `Buổi học` | `ma_buoi`, `ma_lop`, `ngay`, `ma_bai` | Sửa/xoá theo mã |
| `Điểm danh` | `thoi_gian`, `ma_buoi`, `ngay`, `ma_lop`, `ma_hs`, `ho_ten`, `nguon` | **Chỉ thêm dòng**; xoá khi giáo viên bỏ tick |
| `Kết quả` | `thoi_gian`, `ma_buoi`, `ma_bt`, `ma_hs`, `ho_ten`, `lan_thu`, `so_cau_dung`, `tong_so_cau`, `diem`, `chi_tiet` | **Chỉ thêm dòng** |

Quy ước giá trị:

- `xem_dap_an` ∈ `khong` | `sau_moi_cau` | `sau_khi_nop`.
- `so_lan_toi_da`: số nguyên ≥ 1; `0` = không giới hạn.
- Câu hỏi có 2–4 đáp án; `C`, `D` có thể trống. `dap_an` ∈ `A`–`D` và phải trỏ vào đáp án không trống.
- `diem` = `so_cau_dung / tong_so_cau × 10`, làm tròn 2 chữ số thập phân. Mỗi câu 1 điểm.
- `chi_tiet`: JSON `[{ "thu_tu": 1, "chon": "B", "dung": true }, …]`.
- `ngay`: `YYYY-MM-DD`; `thoi_gian`: ISO 8601 theo giờ `Asia/Ho_Chi_Minh`.
- `nguon` ∈ `hoc_sinh` | `giao_vien`.
- `ho_ten` được lưu kèm trong `Điểm danh` / `Kết quả` để giữ lịch sử khi học sinh bị xoá hoặc đổi tên.

### Ghi an toàn

- **Thêm dòng** dùng `values.append` (1 request/thao tác) → không ghi đè khi nhiều học sinh ghi cùng lúc.
- **Sửa / xoá** tìm dòng theo `ma_*` **ngay trước khi ghi**, không dùng số dòng đã lưu trước đó.
- **Lưu bài tập**: 1 request gửi cả bài; server xoá dòng `Câu hỏi` cũ của `ma_bt` và ghi lại toàn bộ trong 1 `batchUpdate`.
- Lỗi 429 / 5xx từ Google: thử lại tối đa 3 lần, backoff tăng dần (vd. 0.5s, 1s, 2s).

## 6. Luồng học sinh

Ưu tiên điện thoại: nút lớn, mỗi màn một việc.

### 6.1 Mở link `/b/<ma_buoi>`

- Hiện lớp, ngày, tên bài học.
- Danh sách học sinh của lớp + ô tìm tên. Chọn tên → bấm **Có mặt** → ghi `Điểm danh` (`nguon = hoc_sinh`).
- Lưu `ma_hs` vào `localStorage` theo `ma_lop`; lần sau hiện "Bạn là **X**? [Có mặt] · Không phải tôi".
- Đã điểm danh buổi này (trên máy này) → vào thẳng trang bài học. Điểm danh trùng không gây lỗi (lưới chỉ xét có/không).

### 6.2 Trang bài học

- Dòng "✅ Đã điểm danh lúc HH:mm".
- Video YouTube nhúng.
- Danh sách bài tập: tên, số câu, trạng thái (chưa làm / điểm gần nhất / còn N lượt / hết lượt).

### 6.3 Làm bài (mỗi màn một câu)

- Thanh tiến độ "Câu i/n", 2–4 nút đáp án lớn.
- **`sau_moi_cau`**: chọn → **Kiểm tra** → API trả đúng/sai + đáp án đúng **của riêng câu đó** → khoá câu, không quay lại sửa.
- **`sau_khi_nop`**, **`khong`**: đi lại tự do giữa các câu; màn **xem lại** liệt kê câu chưa làm; bấm **Nộp bài**.
- Bài đang làm lưu `localStorage` theo khoá `ma_buoi:ma_bt:ma_hs` → tải lại trang không mất.

### 6.4 Kết quả

- Luôn hiện điểm /10 và số câu đúng.
- `sau_khi_nop`, `sau_moi_cau`: hiện từng câu (em chọn gì, đáp án đúng).
- `khong`: chỉ hiện điểm.
- Hiện số lượt còn lại + nút **Làm lại**, hoặc "Đã hết lượt".

### 6.5 Hạn chế đã biết (chấp nhận cho MVP)

- Ai mở link cũng chọn được tên bất kỳ → có thể điểm danh hộ.
- Ở chế độ `sau_moi_cau`, người rành kỹ thuật có thể gọi API kiểm tra lần lượt từng đáp án.
- Cả hai sẽ xử lý cùng bản có đăng nhập học sinh.

## 7. Trang quản lý giáo viên `/quan-ly`

Đăng nhập Google; chỉ email trong `TEACHER_EMAILS` (danh sách phân tách bằng dấu phẩy) được vào. Kiểm tra ở **middleware** (chặn trang) **và** ở **mọi API ghi/đọc dữ liệu quản lý**.

| Màn hình | Chức năng |
|---|---|
| **Tổng quan** | Buổi học hôm nay & gần đây: có mặt/sĩ số, số đã nộp, nút Copy link |
| **Lớp & Học sinh** | CRUD lớp; bảng học sinh sửa tên trực tiếp; ô "Dán danh sách" (mỗi dòng 1 tên) để thêm hàng loạt |
| **Bài học** | Tiêu đề + link YouTube, xem trước video ngay, báo lỗi nếu link không hợp lệ; danh sách bài tập của bài |
| **Soạn bài tập** | Cài đặt `xem_dap_an` (nhãn: *Không cho xem* / *Xem sau mỗi câu* / *Xem sau khi nộp*) và `so_lan_toi_da` (1, 2, 3… / *Không giới hạn*); thẻ câu hỏi 2–4 đáp án, bấm để đánh dấu đúng, kéo thả đổi thứ tự, nhân bản câu; **Xem trước như học sinh**; **Lưu** một lần |
| **Buổi học** | Tạo: lớp + ngày (mặc định hôm nay) + bài học → link, nút Copy, mã QR; danh sách buổi lọc theo lớp |
| **Điểm danh** | Chọn lớp + tháng → lưới học sinh × buổi (✓), cột tổng; bấm ô để tick/bỏ tick (`nguon = giao_vien`); **Xuất Excel** |
| **Kết quả** | Lọc lớp/buổi/bài tập; bảng học sinh, số lần, điểm cao nhất & gần nhất, thời gian; tô màu em chưa nộp; bấm dòng xem chi tiết từng câu; **Xuất Excel** |

Quy tắc:

- Xoá học sinh / bài tập / buổi học đã có dữ liệu → hộp xác nhận; dữ liệu `Điểm danh` / `Kết quả` cũ được giữ.
- Sửa câu hỏi của bài đã có người nộp → cảnh báo "điểm cũ không được chấm lại".
- Xuất Excel = file **CSV UTF-8 có BOM** (Excel mở đúng tiếng Việt).

## 8. API (Route Handlers)

Học sinh (công khai):

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/buoi/[ma_buoi]` | Thông tin buổi, lớp, danh sách học sinh, bài học, bài tập (**không có đáp án**) |
| POST | `/api/diem-danh` | `{ ma_buoi, ma_hs }` → thêm dòng `Điểm danh` |
| GET | `/api/bai-tap/[ma_bt]?ma_hs=` | Câu hỏi (không đáp án) + số lần đã nộp + lượt còn lại |
| POST | `/api/bai-tap/[ma_bt]/kiem-tra` | `{ thu_tu, chon }` → chỉ khi `xem_dap_an = sau_moi_cau`; trả `{ dung, dap_an }` |
| POST | `/api/bai-tap/[ma_bt]/nop` | `{ ma_buoi, ma_hs, tra_loi }` → kiểm tra lượt, chấm, thêm dòng `Kết quả`; trả điểm (+ đáp án tuỳ chế độ) |

Giáo viên (yêu cầu đăng nhập): CRUD cho `lop`, `hoc-sinh` (kèm thêm hàng loạt), `bai-hoc`, `bai-tap` (lưu cả câu hỏi), `buoi-hoc`; `diem-danh` (lưới tháng, tick/bỏ tick); `ket-qua` (danh sách, chi tiết); `xuat/diem-danh.csv`, `xuat/ket-qua.csv`; `trang-thai` (kiểm tra kết nối Sheet).

Mọi body được kiểm tra bằng `zod`; sai → 400 kèm thông báo tiếng Việt.

## 9. Xử lý lỗi

- **Google quá tải / lỗi tạm thời**: retry + backoff (mục 5); hết lượt thử → thông báo tiếng Việt thân thiện, không lộ chi tiết kỹ thuật.
- **Chưa cài đặt xong** (thiếu biến môi trường, Sheet chưa share): trang quản lý hiện màn hướng dẫn nêu rõ việc cần làm (vd. "Share Sheet cho `<email service account>` quyền Editor") + nút **Kiểm tra lại**.
- **Link buổi học sai / đã xoá**: trang "Link không đúng, hỏi lại thầy cô".
- **Mất mạng khi nộp**: bài vẫn trong `localStorage`, hiện nút **Thử lại**.
- **Hết lượt nộp**: server từ chối (409), giao diện hiện điểm gần nhất.

## 10. Kiểm thử

- **Unit (Vitest)** cho `lib/domain`: chấm điểm & quy thang 10; đếm lượt / kiểm tra giới hạn (`0` = không giới hạn); ẩn đáp án theo `xem_dap_an`; dựng lưới điểm danh tháng; ánh xạ dòng ↔ object theo header; tách ID YouTube từ các dạng link (`watch?v=`, `youtu.be/`, `shorts/`, `embed/`); sinh CSV có BOM.
- **Route test** với `FakeRepo`: điểm danh, nộp bài (đủ/thiếu lượt), kiểm tra câu sai chế độ bị từ chối, API quản lý từ chối khi chưa đăng nhập / email không được phép.
- **Kiểm tra thủ công** trên Vercel Preview với Sheet test trước khi giao cho giáo viên.

## 11. Cài đặt & cấu hình

README hướng dẫn từng bước (kèm ảnh): tạo Google Cloud project → bật Sheets API → tạo service account + key → tạo Sheet trắng và share cho service account → tạo OAuth client cho đăng nhập giáo viên → deploy Vercel và đặt biến môi trường.

| Biến | Ý nghĩa |
|---|---|
| `GOOGLE_SHEET_ID` | ID file Sheet |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Email service account |
| `GOOGLE_PRIVATE_KEY` | Private key service account |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | OAuth client đăng nhập giáo viên |
| `AUTH_SECRET` | Khoá ký session Auth.js |
| `TEACHER_EMAILS` | Email giáo viên được phép, phân tách bằng dấu phẩy |
| `NEXT_PUBLIC_BASE_URL` | Địa chỉ web, dùng để tạo link buổi học |

## 12. Giai đoạn triển khai

1. **Nền tảng + luồng học sinh**: khung Next.js, `Repo` + `SheetsRepo` + tự tạo tab, domain logic + test, trang `/b/<ma_buoi>` đầy đủ (điểm danh → video → làm bài → kết quả).
2. **Quản lý nội dung**: đăng nhập giáo viên, Lớp & Học sinh, Bài học, Soạn bài tập, Buổi học (link + QR).
3. **Theo dõi**: Tổng quan, lưới Điểm danh (tick tay), Kết quả + chi tiết, xuất CSV, màn hướng dẫn cài đặt, README.

Giai đoạn 1 có thể chạy thử bằng cách nhập nội dung tạm trực tiếp vào Sheet trước khi có trang quản lý.

## 13. Lưu ý vận hành

- Vercel Hobby chỉ dành cho mục đích **phi thương mại** — người dùng tự cân nhắc nếu lớp có thu phí.
- Sheets API giới hạn khoảng 60 lượt ghi/phút cho mỗi service account; đủ cho lớp ~30 học sinh nhờ cache đọc + 1 request/lượt ghi + retry.
