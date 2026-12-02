"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/quan-ly/buoi-hoc", label: "Buổi học" },
  { href: "/quan-ly/lop", label: "Lớp & Học sinh" },
  { href: "/quan-ly/bai-hoc", label: "Bài học & Bài tập" },
];

export function AdminNav() {
  const pathname = usePathname();
  // Trang soạn bài tập thuộc mục Bài học & Bài tập
  const current = pathname.startsWith("/quan-ly/bai-tap") ? "/quan-ly/bai-hoc" : pathname;
  return (
    <nav aria-label="Điều hướng quản lý" className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
      {ITEMS.map((item) => {
        const active = current === item.href || current.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded-2xl px-4 py-3 font-medium ${
              active ? "bg-blue-600 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200 active:bg-slate-100"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
