import { auth, sheets, type sheets_v4 } from "@googleapis/sheets";
import type { Repo, RowMatch } from "./repo";
import { withRetry } from "./retry";
import { decodeRow, encodeRow, valuesToRecords } from "./rows";
import { type FieldKind, headersOf, type RowTypes, TAB_KEYS, TABS, type TabKey } from "./schema";
import { TtlCache } from "./ttl-cache";

export interface SheetsConfig {
  sheetId: string;
  clientEmail: string;
  privateKey: string;
}

export function sheetsConfigFromEnv(env: NodeJS.ProcessEnv = process.env): SheetsConfig | null {
  const sheetId = env.GOOGLE_SHEET_ID?.trim();
  const clientEmail = env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = normalizePrivateKey(env.GOOGLE_PRIVATE_KEY);
  if (!sheetId || !clientEmail || !privateKey) return null;
  return { sheetId, clientEmail, privateKey };
}

/**
 * Chấp nhận các kiểu dán key hay gặp trên Vercel/.env: có/không ngoặc kép bao ngoài,
 * xuống dòng thật hoặc chuỗi "\n", xuống dòng kiểu Windows.
 */
export function normalizePrivateKey(raw: string | undefined): string {
  let key = (raw ?? "").trim();
  if (key.length >= 2 && (key[0] === '"' || key[0] === "'") && key.at(-1) === key[0]) key = key.slice(1, -1);
  return key.replace(/\\n/g, "\n").replace(/\r\n?/g, "\n").trim();
}

const CONTENT_TTL_MS = 60_000;
const LOG_TTL_MS = 5_000;
const LOG_TABS: readonly TabKey[] = ["diemDanh", "ketQua"];

export class SheetsRepo implements Repo {
  private readonly api: sheets_v4.Sheets;
  private readonly sheetId: string;
  private readonly cache = new TtlCache();
  private readonly headerCache = new Map<TabKey, string[]>();

  constructor(cfg: SheetsConfig) {
    const client = new auth.GoogleAuth({
      credentials: { client_email: cfg.clientEmail, private_key: cfg.privateKey },
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    this.api = sheets({ version: "v4", auth: client });
    this.sheetId = cfg.sheetId;
  }

  private range(tab: TabKey): string {
    return `'${TABS[tab].name}'`;
  }

  private async readValues(tab: TabKey): Promise<unknown[][]> {
    const res = await withRetry(() =>
      this.api.spreadsheets.values.get({ spreadsheetId: this.sheetId, range: this.range(tab) }),
    );
    return (res.data.values ?? []) as unknown[][];
  }

  private async readHeaderRow(tab: TabKey): Promise<string[]> {
    const res = await withRetry(() =>
      this.api.spreadsheets.values.get({ spreadsheetId: this.sheetId, range: `${this.range(tab)}!1:1` }),
    );
    return (res.data.values?.[0] ?? []).map((h) => String(h ?? "").trim());
  }

  async list<K extends TabKey>(tab: K): Promise<RowTypes[K][]> {
    const ttl = LOG_TABS.includes(tab) ? LOG_TTL_MS : CONTENT_TTL_MS;
    const values = await this.cache.get(`values:${tab}`, ttl, () => this.readValues(tab));
    if (values.length > 0) this.headerCache.set(tab, values[0].map((h) => String(h ?? "").trim()));
    return valuesToRecords(values).map((rec) => decodeRow(tab, rec));
  }

  private async headers(tab: TabKey): Promise<string[]> {
    const cached = this.headerCache.get(tab);
    if (cached) return cached;
    const headers = await this.readHeaderRow(tab);
    if (headers.length === 0) {
      throw new Error(`Tab "${TABS[tab].name}" chưa có dòng tiêu đề. Hãy chạy: npm run seed`);
    }
    this.headerCache.set(tab, headers);
    return headers;
  }

  async append<K extends TabKey>(tab: K, row: RowTypes[K]): Promise<void> {
    const headers = await this.headers(tab);
    await withRetry(() =>
      this.api.spreadsheets.values.append({
        spreadsheetId: this.sheetId,
        range: `${this.range(tab)}!A1`,
        valueInputOption: "RAW",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: [encodeRow(tab, row, headers)] },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
  }

  private readonly SHEET_IDS_TTL_MS = 10 * 60_000;

  /** Map tên tab -> sheetId số (cần cho batchUpdate). */
  private async sheetIdOf(tab: TabKey): Promise<number> {
    const ids = await this.cache.get("sheetIds", this.SHEET_IDS_TTL_MS, async () => {
      const meta = await withRetry(() =>
        this.api.spreadsheets.get({ spreadsheetId: this.sheetId, fields: "sheets.properties(sheetId,title)" }),
      );
      const map = new Map<string, number>();
      for (const s of meta.data.sheets ?? []) {
        if (s.properties?.title != null && s.properties.sheetId != null) map.set(s.properties.title, s.properties.sheetId);
      }
      return map;
    });
    const id = ids.get(TABS[tab].name);
    if (id === undefined) throw new Error(`Không tìm thấy tab "${TABS[tab].name}". Hãy chạy: npm run seed`);
    return id;
  }

  /** Đọc mới (bỏ qua cache) và tìm các dòng khớp. index = chỉ số 0-based trên Sheet (dòng header = 0). */
  private async findMatches<K extends TabKey>(
    tab: K,
    match: RowMatch<K>,
  ): Promise<{ headers: string[]; hits: { index: number; row: RowTypes[K]; raw: unknown[] }[] }> {
    const values = await this.readValues(tab);
    if (values.length === 0) throw new Error(`Tab "${TABS[tab].name}" chưa có dòng tiêu đề. Hãy chạy: npm run seed`);
    const headers = values[0].map((h) => String(h ?? "").trim());
    this.headerCache.set(tab, headers);
    const hits: { index: number; row: RowTypes[K]; raw: unknown[] }[] = [];
    for (let i = 1; i < values.length; i++) {
      const raw = values[i] ?? [];
      const rec: Record<string, string> = {};
      let empty = true;
      headers.forEach((h, j) => {
        const v = String(raw[j] ?? "").trim();
        if (v !== "") empty = false;
        if (h) rec[h] = v;
      });
      if (empty) continue;
      const row = decodeRow(tab, rec);
      if (match(row)) hits.push({ index: i, row, raw });
    }
    return { headers, hits };
  }

  async appendMany<K extends TabKey>(tab: K, rows: RowTypes[K][]): Promise<void> {
    if (rows.length === 0) return;
    const headers = await this.headers(tab);
    await withRetry(() =>
      this.api.spreadsheets.values.append({
        spreadsheetId: this.sheetId,
        range: `${this.range(tab)}!A1`,
        valueInputOption: "RAW",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: rows.map((r) => encodeRow(tab, r, headers)) },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
  }

  async updateWhere<K extends TabKey>(tab: K, match: RowMatch<K>, patch: Partial<RowTypes[K]>): Promise<number> {
    const { headers, hits } = await this.findMatches(tab, match);
    if (hits.length === 0) return 0;
    const fields = TABS[tab].fields as Record<string, FieldKind>;
    const data = hits.map(({ index, row, raw }) => {
      const encoded = encodeRow(tab, { ...row, ...patch }, headers);
      // Giữ nguyên ô của các cột lạ do giáo viên tự thêm
      const values = headers.map((h, j) => (fields[h] ? encoded[j] : String(raw[j] ?? "")));
      return { range: `${this.range(tab)}!A${index + 1}`, values: [values] };
    });
    await withRetry(() =>
      this.api.spreadsheets.values.batchUpdate({
        spreadsheetId: this.sheetId,
        requestBody: { valueInputOption: "RAW", data },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
    return hits.length;
  }

  private deleteRequests(sheetId: number, indexes: number[]): sheets_v4.Schema$Request[] {
    return [...indexes]
      .sort((a, b) => b - a)
      .map((i) => ({ deleteDimension: { range: { sheetId, dimension: "ROWS", startIndex: i, endIndex: i + 1 } } }));
  }

  async removeWhere<K extends TabKey>(tab: K, match: RowMatch<K>): Promise<number> {
    const { hits } = await this.findMatches(tab, match);
    if (hits.length === 0) return 0;
    const sheetId = await this.sheetIdOf(tab);
    await withRetry(() =>
      this.api.spreadsheets.batchUpdate({
        spreadsheetId: this.sheetId,
        requestBody: { requests: this.deleteRequests(sheetId, hits.map((h) => h.index)) },
      }),
    );
    this.cache.invalidate(`values:${tab}`);
    return hits.length;
  }

  async replaceWhere<K extends TabKey>(tab: K, match: RowMatch<K>, rows: RowTypes[K][]): Promise<void> {
    const { headers, hits } = await this.findMatches(tab, match);
    if (hits.length === 0 && rows.length === 0) return;
    const sheetId = await this.sheetIdOf(tab);
    const requests: sheets_v4.Schema$Request[] = this.deleteRequests(sheetId, hits.map((h) => h.index));
    if (rows.length > 0) {
      requests.push({
        appendCells: {
          sheetId,
          fields: "userEnteredValue",
          rows: rows.map((r) => ({
            values: encodeRow(tab, r, headers).map((v) => ({ userEnteredValue: { stringValue: v } })),
          })),
        },
      });
    }
    await withRetry(() =>
      this.api.spreadsheets.batchUpdate({ spreadsheetId: this.sheetId, requestBody: { requests } }),
    );
    this.cache.invalidate(`values:${tab}`);
  }

  /** Tạo tab còn thiếu và ghi header cho tab trống. Trả về tên các tab vừa tạo. */
  async ensureSchema(): Promise<string[]> {
    const meta = await withRetry(() =>
      this.api.spreadsheets.get({ spreadsheetId: this.sheetId, fields: "sheets.properties.title" }),
    );
    const existing = new Set((meta.data.sheets ?? []).map((s) => s.properties?.title ?? ""));
    const missing = TAB_KEYS.filter((k) => !existing.has(TABS[k].name));
    if (missing.length > 0) {
      await withRetry(() =>
        this.api.spreadsheets.batchUpdate({
          spreadsheetId: this.sheetId,
          requestBody: { requests: missing.map((k) => ({ addSheet: { properties: { title: TABS[k].name } } })) },
        }),
      );
    }
    for (const k of TAB_KEYS) {
      if ((await this.readHeaderRow(k)).length > 0) continue;
      await withRetry(() =>
        this.api.spreadsheets.values.update({
          spreadsheetId: this.sheetId,
          range: `${this.range(k)}!A1`,
          valueInputOption: "RAW",
          requestBody: { values: [headersOf(k)] },
        }),
      );
    }
    return missing.map((k) => TABS[k].name);
  }
}
