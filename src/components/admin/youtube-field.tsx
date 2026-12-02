"use client";

import { parseYoutubeId, youtubeEmbedUrl } from "@/lib/domain/youtube";
import { inputClass } from "./ui";

/** true nếu ô có nội dung nhưng không phải link YouTube hợp lệ. */
export function isInvalidYoutube(value: string): boolean {
  return value.trim() !== "" && parseYoutubeId(value) === null;
}

/** Ô nhập link YouTube (không bắt buộc) + video xem trước khi link hợp lệ. */
export function YoutubeField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const videoId = value.trim() ? parseYoutubeId(value) : null;
  const invalid = isInvalidYoutube(value);
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        Link YouTube <span className="font-normal text-slate-500">(không bắt buộc)</span>
      </label>
      <input
        id={id}
        type="url"
        inputMode="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://youtu.be/…"
        aria-invalid={invalid}
        className={`${inputClass} ${invalid ? "border-red-500" : ""}`}
      />
      {invalid && <p className="text-sm text-red-600">Link YouTube không hợp lệ</p>}
      {videoId && (
        <iframe
          src={youtubeEmbedUrl(videoId)}
          title="Video xem trước"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="aspect-video w-full rounded-2xl bg-black"
        />
      )}
    </div>
  );
}
