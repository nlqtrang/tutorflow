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
