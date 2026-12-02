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
