import { type FieldKind, type RowTypes, TABS, type TabKey } from "./schema";

export type RawRecord = Record<string, string>;

/** Dòng đầu là header; các dòng sau thành object theo tên header. */
export function valuesToRecords(values: unknown[][] | null | undefined): RawRecord[] {
  if (!values || values.length === 0) return [];
  const headers = values[0].map((h) => String(h ?? "").trim());
  const out: RawRecord[] = [];
  for (const row of values.slice(1)) {
    const cells = headers.map((_, i) => String(row[i] ?? "").trim());
    if (cells.every((c) => c === "")) continue;
    const rec: RawRecord = {};
    headers.forEach((h, i) => {
      if (h) rec[h] = cells[i];
    });
    out.push(rec);
  }
  return out;
}

function fieldsOf(key: TabKey): Record<string, FieldKind> {
  return TABS[key].fields as Record<string, FieldKind>;
}

export function decodeRow<K extends TabKey>(key: K, rec: RawRecord): RowTypes[K] {
  const obj: Record<string, unknown> = {};
  for (const [name, kind] of Object.entries(fieldsOf(key))) {
    const raw = rec[name] ?? "";
    if (kind === "number") {
      const n = Number(raw.replace(",", "."));
      obj[name] = Number.isFinite(n) ? n : 0;
    } else if (kind === "json") {
      try {
        obj[name] = raw ? JSON.parse(raw) : [];
      } catch {
        obj[name] = [];
      }
    } else {
      obj[name] = raw;
    }
  }
  return obj as unknown as RowTypes[K];
}

/** Xếp giá trị theo `headers` (header thật đang có trên Sheet). */
export function encodeRow<K extends TabKey>(key: K, row: RowTypes[K], headers: string[]): string[] {
  const fields = fieldsOf(key);
  const r = row as unknown as Record<string, unknown>;
  return headers.map((h) => {
    const kind = fields[h];
    if (!kind) return "";
    const v = r[h];
    if (kind === "json") return JSON.stringify(v ?? []);
    return v === undefined || v === null ? "" : String(v);
  });
}
