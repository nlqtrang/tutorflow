const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Trả về ID 11 ký tự từ mọi dạng link YouTube phổ biến, hoặc null. */
export function parseYoutubeId(input: string): string | null {
  const raw = input.trim();
  if (ID_RE.test(raw)) return raw;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m)\./, "");
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = url.pathname.slice(1).split("/")[0] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      candidate = url.searchParams.get("v");
    } else {
      const m = /^\/(embed|shorts|live)\/([^/]+)/.exec(url.pathname);
      if (m) candidate = m[2];
    }
  }

  return candidate && ID_RE.test(candidate) ? candidate : null;
}

export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}`;
}
