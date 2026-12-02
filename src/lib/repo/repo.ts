import type { RowTypes, TabKey } from "./schema";

export type RowMatch<K extends TabKey> = (row: RowTypes[K]) => boolean;

/** Nơi duy nhất biết về lưu trữ. */
export interface Repo {
  list<K extends TabKey>(tab: K): Promise<RowTypes[K][]>;
  append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void>;
  appendMany<K extends TabKey>(tab: K, rows: RowTypes[K][]): Promise<void>;
  /** Gộp `patch` vào mọi dòng khớp. Trả về số dòng đã sửa. */
  updateWhere<K extends TabKey>(tab: K, match: RowMatch<K>, patch: Partial<RowTypes[K]>): Promise<number>;
  /** Xoá mọi dòng khớp. Trả về số dòng đã xoá. */
  removeWhere<K extends TabKey>(tab: K, match: RowMatch<K>): Promise<number>;
  /** Xoá mọi dòng khớp rồi thêm `rows` (một thao tác). */
  replaceWhere<K extends TabKey>(tab: K, match: RowMatch<K>, rows: RowTypes[K][]): Promise<void>;
}
