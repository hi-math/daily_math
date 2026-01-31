// app/page.tsx
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="bg-gradient-to-b from-slate-900 to-slate-800 text-slate-50">
      <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-16 md:flex-row md:items-center">
        <div className="flex-1 space-y-4">
          <p className="text-sm tracking-wide text-amber-200">
            무료 수학 학습지 생성기
          </p>
          <h1 className="text-3xl font-bold md:text-4xl">
            매일 새로 만드는
            <br />
            나만의 수학 프린트
          </h1>
          <p className="text-sm text-slate-200 md:text-base">
            학년과 유형을 선택해서 연산 학습지를 만들고,
            <br />
            문제지 번호로 정답지를 바로 확인할 수 있습니다.
          </p>
          <div className="flex gap-3 pt-2">
            <Link
              href="/worksheets"
              className="rounded-md bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300"
            >
              연산문제지 만들기
            </Link>
            <Link
              href="/answers"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-50 hover:bg-slate-800"
            >
              정답지 확인
            </Link>
          </div>
        </div>

        {/* 오른쪽에 A4 느낌 프리뷰 박스 하나 */}
        <div className="flex-1">
          <div className="mx-auto h-72 w-52 rotate-[-2deg] rounded-lg border border-slate-600 bg-slate-900 shadow-xl shadow-black/40">
            <div className="flex h-full flex-col p-3 text-[11px] text-slate-100">
              <div className="mb-2 flex items-center justify-between border-b border-slate-700 pb-1">
                <span className="font-semibold">3학년</span>
                <span>덧셈과 뺄셈</span>
              </div>
              <p className="mb-1">다음 세 수의 덧셈을 계산해 보세요.</p>
              <div className="flex-1 rounded border border-dashed border-slate-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
