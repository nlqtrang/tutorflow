export type CsvCell = string | number | null | undefined;

const BOM = "\uFEFF";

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
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-");
}
