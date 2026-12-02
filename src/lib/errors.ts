/** Lỗi nghiệp vụ có mã HTTP và thông báo tiếng Việt hiển thị được cho người dùng. */
export class AppError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}
