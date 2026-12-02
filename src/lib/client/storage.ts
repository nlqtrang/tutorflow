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
