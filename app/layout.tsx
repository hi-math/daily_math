// app/layout.tsx
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: "안녕수학",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const year = new Date().getFullYear();

  return (
    <html lang="ko">
      <body className="bg-[#e5d5b9] text-slate-900">
        {/* 전체 레이아웃 래퍼 */}
        <div className="flex min-h-screen flex-col bg-[#e5d5b9] text-slate-900">
          {/* 🔹 상단 헤더 */}
          <header className="sticky top-0 z-50 border-b border-[#373d46] bg-[#20252f] text-[#f5f3ea] print:hidden">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
              <Link href="/" className="text-lg font-bold">
                <span className="text-[#f5f3ea]">안녕수학</span>
                <span className="text-[#f4c46d]">+</span>
              </Link>
              <nav className="flex gap-4 text-sm">
                <Link href="/worksheets" className="hover:text-[#f4c46d]">
                  연산문제지
                </Link>
                <Link href="/answers" className="hover:text-[#f4c46d]">
                  정답지
                </Link>
              </nav>
            </div>
          </header>

          {/* 🔹 본문 */}
          <main className="flex-1">
            <div
              className="
                mx-auto 
                max-w-5xl 
                px-4 
                py-4
                print:m-0 
                print:max-w-none 
                print:px-0 
                print:py-0
              "
            >
              {children}
            </div>
          </main>

          {/* 🔹 푸터 */}
          <footer className="border-t border-[#8c8172] bg-[#e0cfb1] text-xs text-[#51473a] print:hidden">
            <div className="mx-auto flex max-w-5xl justify-between px-4 py-3">
              <div className="space-x-2">
                <Link href="/notice">공지사항</Link>
                <span>|</span>
                <Link href="/faq">자주 묻는 질문</Link>
              </div>
              <div>© {year} 안녕수학</div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
