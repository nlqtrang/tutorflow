import type { RowTypes, TabKey } from "./schema";

/** Nơi duy nhất biết về lưu trữ. Kế hoạch 2 sẽ thêm update/remove/replace. */
export interface Repo {
  list<K extends TabKey>(tab: K): Promise<RowTypes[K][]>;
  append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void>;
}
