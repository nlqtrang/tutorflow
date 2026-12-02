"use client";

import { useState } from "react";
import { normalizeForSearch } from "@/lib/domain/text";
import { apiFetch } from "@/lib/client/api";
import { keys, readJson, writeJson, type StoredCheckIn } from "@/lib/client/storage";
import type { SessionView } from "@/lib/student/service";

export function NamePicker({ view, onDone }: { view: SessionView; onDone: (c: StoredCheckIn) => void }) {
  const { ma_buoi } = view.buoi;
  const { ma_lop } = view.lop;
  const [remembered] = useState(() => {
    const id = readJson<string>(keys.student(ma_lop));
    return view.hocSinh.find((h) => h.ma_hs === id) ?? null;
  });
  const [mode, setMode] = useState<"confirm" | "list">(remembered ? "confirm" : "list");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(remembered?.ma_hs ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const q = normalizeForSearch(query);
  const filtered = view.hocSinh.filter((h) => normalizeForSearch(h.ho_ten).includes(q));
  const selected = view.hocSinh.find((h) => h.ma_hs === selectedId) ?? null;

  async function markPresent() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const r = await apiFetch<{ thoi_gian: string }>("/api/diem-danh", { ma_buoi, ma_hs: selected.ma_hs });
      const c: StoredCheckIn = { ma_hs: selected.ma_hs, ho_ten: selected.ho_ten, thoi_gian: r.thoi_gian };
      writeJson(keys.student(ma_lop), selected.ma_hs);
      writeJson(keys.checkIn(ma_buoi), c);
      onDone(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  const presentButton = (
    <button
      type="button"
      onClick={markPresent}
      disabled={!selected || busy}
      className="w-full rounded-2xl bg-blue-600 py-4 text-lg font-semibold text-white shadow disabled:bg-slate-300"
    >
      {busy ? "Đang điểm danh…" : "✋ Có mặt"}
    </button>
  );
  const errorLine = error && (
    <p role="alert" className="text-red-600">
      {error}
    </p>
  );

  if (mode === "confirm" && remembered) {
    return (
      <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-lg">
          Bạn là <strong>{remembered.ho_ten}</strong>?
        </p>
        {presentButton}
        <button
          type="button"
          onClick={() => {
            setMode("list");
            setSelectedId(null);
          }}
          className="w-full py-2 text-slate-600 underline"
        >
          Không phải tôi
        </button>
        {errorLine}
      </section>
    );
  }

  if (view.hocSinh.length === 0) {
    return <p className="rounded-2xl bg-amber-50 p-4 text-amber-800">Lớp chưa có học sinh nào. Hãy báo thầy cô.</p>;
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold">Bạn là ai?</h2>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="🔍 Tìm tên…"
        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base"
      />
      <ul className="max-h-80 space-y-2 overflow-y-auto">
        {filtered.map((h) => (
          <li key={h.ma_hs}>
            <button
              type="button"
              onClick={() => setSelectedId(h.ma_hs)}
              className={`w-full rounded-xl border px-4 py-3 text-left text-base ${
                h.ma_hs === selectedId ? "border-blue-600 bg-blue-50 font-semibold" : "border-slate-200"
              }`}
            >
              {h.ho_ten}
            </button>
          </li>
        ))}
        {filtered.length === 0 && <li className="text-slate-500">Không thấy tên phù hợp.</li>}
      </ul>
      {presentButton}
      {errorLine}
    </section>
  );
}
