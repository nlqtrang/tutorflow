export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** GET khi không có body, POST JSON khi có body. Lỗi luôn có thông báo tiếng Việt. */
export async function apiFetch<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res =
      body === undefined
        ? await fetch(url, { cache: "no-store" })
        : await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
  } catch {
    throw new ApiError(0, "Mất kết nối mạng. Kiểm tra mạng rồi thử lại.");
  }
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error ?? "Có lỗi xảy ra, vui lòng thử lại.";
    throw new ApiError(res.status, message);
  }
  return data as T;
}
