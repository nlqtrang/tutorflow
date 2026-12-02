import type { Repo } from "./repo";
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
}
