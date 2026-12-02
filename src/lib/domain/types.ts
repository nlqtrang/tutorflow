export type XemDapAn = "khong" | "sau_moi_cau" | "sau_khi_nop";
export type Option = "A" | "B" | "C" | "D";
export const OPTIONS: readonly Option[] = ["A", "B", "C", "D"];
/** giao_vien_huy = giáo viên bỏ tick (dòng đánh dấu huỷ, log vẫn chỉ thêm dòng). */
export type Nguon = "hoc_sinh" | "giao_vien" | "giao_vien_huy";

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
