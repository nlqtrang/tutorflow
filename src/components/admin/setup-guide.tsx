import type { ReactNode } from "react";
import type { SetupIssue } from "@/lib/setup/diagnose";
import { CopyText } from "./copy-text";

const codeClass = "break-all rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-800";

function Code({ children }: { children: ReactNode }) {
  return <code className={codeClass}>{children}</code>;
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="space-y-4">{children}</ol>;
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-base font-bold text-white"
      >
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-2 pt-0.5 text-lg leading-relaxed text-slate-800">{children}</div>
    </li>
  );
}

function Heading({ title, intro }: { title: string; intro: ReactNode }) {
  return (
    <div className="space-y-2">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="text-lg leading-relaxed text-slate-600">{intro}</p>
    </div>
  );
}

function CopyBox({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
      <span className="min-w-0 flex-1 break-all px-1 font-mono text-sm">{value}</span>
      <CopyText text={value} label={label} />
    </div>
  );
}

const redeployStep = (n: number) => (
  <Step n={n}>
    Vào <b>Deployments</b> → bấm dấu <b>⋯</b> ở lần deploy mới nhất → <b>Redeploy</b>. (Biến mới chỉ có hiệu lực sau khi
    deploy lại.)
  </Step>
);

function Body({ issue }: { issue: SetupIssue }) {
  switch (issue.kind) {
    case "missing_env":
      return (
        <>
          <Heading
            title="Chưa nối với Google Sheet"
            intro="Hệ thống cần 3 thông tin để đọc và ghi dữ liệu vào Google Sheet của bạn."
          />
          <div className="space-y-1 text-base text-slate-700">
            <p>Đang thiếu:</p>
            <ul className="flex flex-wrap gap-2">
              {issue.missing.map((k) => (
                <li key={k}>
                  <Code>{k}</Code>
                </li>
              ))}
            </ul>
          </div>
          <Steps>
            <Step n={1}>
              Mở Vercel → chọn project → <b>Settings → Environment Variables</b>.
            </Step>
            <Step n={2}>
              <p>Thêm các biến sau:</p>
              <ul className="list-disc space-y-2 pl-5 text-base">
                <li>
                  <Code>GOOGLE_SHEET_ID</Code> = đoạn nằm giữa <Code>/d/</Code> và <Code>/edit</Code> trong link Google
                  Sheet.
                </li>
                <li>
                  <Code>GOOGLE_SERVICE_ACCOUNT_EMAIL</Code> = giá trị <Code>client_email</Code> trong file JSON key.
                </li>
                <li>
                  <Code>GOOGLE_PRIVATE_KEY</Code> = giá trị <Code>private_key</Code> trong file JSON (dán cả dòng{" "}
                  <Code>-----BEGIN PRIVATE KEY-----</Code> … <Code>-----END PRIVATE KEY-----</Code>).
                </li>
              </ul>
            </Step>
            {redeployStep(3)}
            <Step n={4}>
              Quay lại đây và bấm <b>Kiểm tra lại</b>.
            </Step>
          </Steps>
        </>
      );
    case "not_shared":
      return (
        <>
          <Heading
            title="Google Sheet chưa được chia sẻ cho hệ thống"
            intro="Hệ thống đăng nhập bằng một “tài khoản hệ thống” riêng. Bạn cần cho tài khoản này quyền sửa Google Sheet."
          />
          <Steps>
            <Step n={1}>Mở Google Sheet của bạn.</Step>
            <Step n={2}>
              Bấm nút <b>Chia sẻ</b> ở góc trên bên phải.
            </Step>
            <Step n={3}>
              <p>Dán email sau vào ô thêm người:</p>
              <CopyBox value={issue.serviceEmail} label="Copy email" />
            </Step>
            <Step n={4}>
              Chọn quyền <b>Người chỉnh sửa</b>, bỏ tick “Thông báo cho mọi người”, rồi bấm <b>Chia sẻ</b> (hoặc{" "}
              <b>Gửi</b>).
            </Step>
            <Step n={5}>
              Quay lại đây và bấm <b>Kiểm tra lại</b>.
            </Step>
          </Steps>
        </>
      );
    case "sheet_not_found":
      return (
        <>
          <Heading
            title="Không tìm thấy Google Sheet"
            intro="Hệ thống không mở được Google Sheet với mã (ID) dưới đây, có thể mã bị copy sai."
          />
          <div className="space-y-1 text-base text-slate-700">
            <p>ID đang dùng:</p>
            <CopyBox value={issue.sheetId} label="Copy ID" />
          </div>
          <Steps>
            <Step n={1}>
              <p>
                Mở Google Sheet, nhìn vào link: <Code>https://docs.google.com/spreadsheets/d/&lt;ID&gt;/edit</Code>.
                Copy đúng đoạn <b>&lt;ID&gt;</b> ở giữa.
              </p>
            </Step>
            <Step n={2}>
              Vào Vercel → <b>Settings → Environment Variables</b>, sửa <Code>GOOGLE_SHEET_ID</Code> cho đúng.
            </Step>
            {redeployStep(3)}
            <Step n={4}>
              Quay lại đây và bấm <b>Kiểm tra lại</b>.
            </Step>
          </Steps>
        </>
      );
    case "api_disabled":
      return (
        <>
          <Heading
            title="Google Sheets API chưa được bật"
            intro="Dịch vụ Google Sheets cần được bật một lần trong dự án Google Cloud của bạn."
          />
          <Steps>
            <Step n={1}>
              Mở <b>Google Cloud Console</b> và chọn đúng project đã tạo tài khoản hệ thống.
            </Step>
            <Step n={2}>
              Vào <b>APIs &amp; Services → Library</b>.
            </Step>
            <Step n={3}>
              Tìm “<b>Google Sheets API</b>” rồi bấm <b>Enable</b>.
            </Step>
            <Step n={4}>
              Chờ 1–2 phút, sau đó quay lại đây và bấm <b>Kiểm tra lại</b>.
            </Step>
          </Steps>
        </>
      );
    case "bad_key":
      return (
        <>
          <Heading
            title="Khoá của tài khoản hệ thống không đúng"
            intro="Hệ thống không đọc được khoá bí mật (private key). Thường do dán thiếu hoặc sai."
          />
          <Steps>
            <Step n={1}>Mở lại file JSON key đã tải về từ Google Cloud.</Step>
            <Step n={2}>
              Dán lại nguyên giá trị <Code>private_key</Code> vào biến <Code>GOOGLE_PRIVATE_KEY</Code> trên Vercel (giữ{" "}
              <Code>\n</Code> hoặc xuống dòng thật đều được).
            </Step>
            <Step n={3}>
              Kiểm tra <Code>GOOGLE_SERVICE_ACCOUNT_EMAIL</Code> lấy từ cùng file JSON đó.
            </Step>
            {redeployStep(4)}
            <Step n={5}>
              Quay lại đây và bấm <b>Kiểm tra lại</b>.
            </Step>
          </Steps>
          <p className="text-base text-slate-600">
            Mất file key? Tạo key mới: <b>IAM &amp; Admin → Service Accounts</b> → chọn tài khoản →{" "}
            <b>Keys → Add key → JSON</b>.
          </p>
        </>
      );
    case "unknown":
      return (
        <>
          <Heading
            title="Chưa kết nối được Google Sheet"
            intro="Hệ thống gặp lỗi chưa rõ nguyên nhân khi kết nối. Hãy kiểm tra lần lượt các việc sau."
          />
          <p className="break-words text-sm text-slate-500">{issue.detail}</p>
          <Steps>
            <Step n={1}>
              Kiểm tra 3 biến môi trường trên Vercel: <Code>GOOGLE_SHEET_ID</Code>,{" "}
              <Code>GOOGLE_SERVICE_ACCOUNT_EMAIL</Code>, <Code>GOOGLE_PRIVATE_KEY</Code>.
            </Step>
            <Step n={2}>Kiểm tra Google Sheet đã chia sẻ quyền Người chỉnh sửa cho tài khoản hệ thống chưa.</Step>
            <Step n={3}>Kiểm tra Google Sheets API đã được bật trong Google Cloud chưa.</Step>
            <Step n={4}>
              Bấm <b>Kiểm tra lại</b>.
            </Step>
          </Steps>
        </>
      );
  }
}

export function SetupGuide({ issue }: { issue: SetupIssue }) {
  return (
    <div className="space-y-5">
      <Body issue={issue} />
      <p className="text-sm text-slate-500">
        Các tab và dòng tiêu đề trong Sheet sẽ được tự tạo khi kết nối thành công. Hướng dẫn đầy đủ: README → Cài đặt
        Google Sheet.
      </p>
    </div>
  );
}
