interface Entry {
  value: Promise<unknown>;
  expires: number;
}

/** Cache theo khoá có hạn dùng; các lần gọi đồng thời dùng chung 1 promise; lỗi không được cache. */
export class TtlCache {
  private entries = new Map<string, Entry>();
  private readonly now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  get<V>(key: string, ttlMs: number, load: () => Promise<V>): Promise<V> {
    const hit = this.entries.get(key);
    if (hit && hit.expires > this.now()) return hit.value as Promise<V>;
    const value = load();
    this.entries.set(key, { value, expires: this.now() + ttlMs });
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    return value;
  }

  invalidate(key: string): void {
    this.entries.delete(key);
  }
}
