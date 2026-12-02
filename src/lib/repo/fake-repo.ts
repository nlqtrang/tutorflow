import type { Repo, RowMatch } from "./repo";
import type { RowTypes, TabKey } from "./schema";

export type FakeData = { [K in TabKey]?: RowTypes[K][] };
type Store = { [K in TabKey]: RowTypes[K][] };

function emptyStore(): Store {
  return { lop: [], hocSinh: [], baiHoc: [], baiTap: [], cauHoi: [], buoiHoc: [], diemDanh: [], ketQua: [] };
}

/** Repo trong bộ nhớ: dùng cho test và chế độ demo khi chạy local. */
export class FakeRepo implements Repo {
  private data: Store;

  constructor(initial: FakeData = {}) {
    this.data = { ...emptyStore(), ...structuredClone(initial) } as Store;
  }

  async list<K extends TabKey>(tab: K): Promise<RowTypes[K][]> {
    return structuredClone(this.data[tab]);
  }

  async append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void> {
    (this.data[tab] as RowTypes[K][]).push(structuredClone(row));
  }

  async appendMany<K extends TabKey>(tab: K, rows: RowTypes[K][]): Promise<void> {
    for (const row of rows) await this.append(tab, row);
  }

  async updateWhere<K extends TabKey>(tab: K, match: RowMatch<K>, patch: Partial<RowTypes[K]>): Promise<number> {
    const rows = this.data[tab] as RowTypes[K][];
    let n = 0;
    rows.forEach((row, i) => {
      if (match(row)) {
        rows[i] = { ...row, ...structuredClone(patch) };
        n++;
      }
    });
    return n;
  }

  async removeWhere<K extends TabKey>(tab: K, match: RowMatch<K>): Promise<number> {
    const rows = this.data[tab] as RowTypes[K][];
    const keep = rows.filter((r) => !match(r));
    const removed = rows.length - keep.length;
    rows.splice(0, rows.length, ...keep);
    return removed;
  }

  async replaceWhere<K extends TabKey>(tab: K, match: RowMatch<K>, rows: RowTypes[K][]): Promise<void> {
    await this.removeWhere(tab, match);
    await this.appendMany(tab, rows);
  }
}
