import { asciiFilename } from "@/lib/domain/csv";
import { AppError } from "@/lib/errors";
import { setupErrorMessage } from "@/lib/setup/diagnose";

/** RFC 5987: encodeURIComponent còn để lại ' ( ) * — phải mã hoá tiếp. */
function rfc5987(s: string): string {
  return encodeURIComponent(s).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${asciiFilename(filename)}"; filename*=UTF-8''${rfc5987(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Nút "Xuất Excel" là link thường -> lỗi hiển thị thẳng trong trình duyệt:
 * hết phiên -> về trang đăng nhập; lỗi khác -> một câu tiếng Việt dễ hiểu (không phải JSON).
 */
export function exportErrorResponse(e: unknown, req: Request): Response {
  if (e instanceof AppError && e.status === 401) {
    return Response.redirect(new URL("/quan-ly/dang-nhap", req.url), 303);
  }
  let status = 500;
  let message = "Hệ thống đang bận, vui lòng thử lại sau ít phút.";
  if (e instanceof AppError) {
    status = e.status;
    message = e.message;
  } else {
    const setupMsg = setupErrorMessage(e);
    if (setupMsg) message = setupMsg;
    else console.error(e);
  }
  return new Response(`Không xuất được file: ${message}`, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
