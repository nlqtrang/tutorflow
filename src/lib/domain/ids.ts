const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Mã ngắn ngẫu nhiên dùng cho ma_lop, ma_buoi, ... (khó đoán, dễ đọc). */
export function newId(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}
