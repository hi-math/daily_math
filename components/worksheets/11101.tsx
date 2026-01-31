// components/worksheets/11101.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { UNIT_TREE } from "@/lib/unitTree";

type WorksheetProps = {
  showAnswers?: boolean; // 정답지에서 true로 사용
  sheetCode: string; // 부모에서 내려주는 문제지 코드 (시드 역할)
};

// 재현 가능한 시드 기반 난수 (mulberry32)
function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 문자열 코드 → 시드
function parseSeedFromCode(code: string): number {
  if (!code) return 1;
  let h = 0;
  for (let i = 0; i < code.length; i += 1) {
    h = (h * 31 + code.charCodeAt(i)) >>> 0;
  }
  return h || 1;
}

// 2 이상 max 이하 자연수에서 중복 없이 count개 뽑기
function pickRandomNumbersUpTo(
  seed: number,
  count: number,
  max: number,
): number[] {
  const rng = mulberry32(seed);
  const pool: number[] = [];
  for (let n = 2; n <= max; n += 1) {
    pool.push(n);
  }

  const result: number[] = [];
  while (result.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const [val] = pool.splice(idx, 1);
    result.push(val);
  }
  return result;
}

// 소수 판별
function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  const limit = Math.floor(Math.sqrt(n));
  for (let d = 3; d <= limit; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

// ───────────────── 헤더용: sheetCode → 단원/내용 찾기 ─────────────────

function findHeaderFromSheetCode(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "11101";

  for (const grade of UNIT_TREE) {
    for (const semester of grade.semesters) {
      for (const unit of semester.units) {
        const content = unit.contents.find((c) => c.code === contentCode);
        if (content) {
          return {
            gradeLabel: grade.label,        // "1학년"
            semesterLabel: semester.label,  // "1학기"
            unitTitle: unit.unitName,       // "1. 소수와 합성수"
            contentTitle: content.name,     // "소수 판별 연습" 등
          };
        }
      }
    }
  }

  // 매칭 실패 시 기존 하드코딩 값으로
  return {
    gradeLabel: "1학년",
    semesterLabel: "1학기",
    unitTitle: "1. 소수와 합성수",
    contentTitle: "소수 판별 연습",
  };
}

export default function Page11101({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  // 🔹 2~100 자연수 30개, 작은 수가 앞번호로 오도록 정렬
  const numbers = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    const nums = pickRandomNumbersUpTo(seed, 30, 100);
    return nums.sort((a, b) => a - b);
  }, [sheetCode]);

  // 🔹 헤더 텍스트: sheetCode → UNIT_TREE에서 찾아오기
  const { gradeLabel, semesterLabel, unitTitle, contentTitle } = useMemo(
    () => findHeaderFromSheetCode(sheetCode),
    [sheetCode],
  );

  // ✅ QR에 넣을 URL (정답지 모드)
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    if (!sheetCode) return;
    if (typeof window === "undefined") return;

    const origin = window.location.origin;
    const url = `${origin}/worksheets?mode=answer&sheet=${encodeURIComponent(
      sheetCode,
    )}`;
    setQrUrl(url);
  }, [sheetCode]);

  return (
    <div className="flex items-start justify-center bg-slate-100 py-4 print:bg-white print:py-0">
      <div
        className="bg-white shadow-sm print:shadow-none"
        style={{
          width: "210mm",
          height: "285mm",
          paddingTop: "20mm",
          paddingRight: "10mm",
          paddingBottom: "6mm",
          paddingLeft: "10mm",
          boxSizing: "border-box",
        }}
      >
        {/* 헤더 전체 박스 */}
        <div
          className="mb-4 rounded-sm border border-slate-300 bg-slate-50 print:bg-slate-100"
          style={{ padding: "6px 8px" }}
        >
          <header className="flex h-[70px] items-stretch">
            {/* 왼쪽: 로고/제목 */}
            <div className="flex w-[25%] flex-col items-center justify-center border-r border-slate-300 pr-2 text-center">
              <div className="text-lg font-bold leading-tight">안녕수학</div>
            </div>

            {/* 가운데: 학년/단원/소제목 */}
            <div className="flex w-[50%] flex-col justify-center px-3">
              <div className="text-xs text-slate-600">
                중학교 {gradeLabel} {semesterLabel}
              </div>
              <div className="text-sm font-semibold text-slate-800">
                {unitTitle}
              </div>
              <div className="text-xs text-slate-600">
                {contentTitle}
              </div>
            </div>

            {/* 오른쪽: 이름/날짜/문제지 코드 + QR자리 */}
            <div className="flex w-[25%] items-stretch border-l border-slate-300 pl-2 text-[10px]">
              <div className="flex flex-1 flex-col justify-center">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                  <span className="mr-1 whitespace-nowrap">이름</span>
                  <span className="inline-block h-4 w-20 border-b border-slate-400" />
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="mr-1 whitespace-nowrap">날짜</span>
                  <span className="inline-block h-4 w-20 border-b border-slate-400" />
                </div>
                <div className="mt-1 text-[9px] text-slate-500">
                  문제지 코드: {sheetCode || "-"}
                </div>
              </div>

              {/* ✅ QR 코드 영역 */}
              <div className="ml-2 flex w-[52px] items-center justify-center">
                <div className="flex h-[52px] w-[52px] items-center justify-center border border-dashed border-slate-400 bg-white">
                  {qrUrl ? (
                    <QRCode
                      value={qrUrl}
                      size={48}
                      style={{ width: "48px", height: "48px" }}
                    />
                  ) : (
                    <span className="text-[8px] text-slate-400">QR</span>
                  )}
                </div>
              </div>
            </div>
          </header>
        </div>

        {/* 본문 – 3번 시트와 동일 레이아웃 */}
        <main className="mt-5 h-[calc(100%-80px)] print:mt-2 print:h-[calc(100%-80px)] pl-4">
          <div className="mb-3 text-sm font-semibold">
            다음 자연수 중에서 소수인 것을 고르시오.
          </div>

          {numbers.length === 0 ? (
            <div className="text-xs text-slate-400">문제 생성 중…</div>
          ) : (
            <div className="grid h-full grid-cols-3 gap-y-[2px] text-[12px] leading-tight">
              {numbers.map((n, idx) => {
                const prime = isPrime(n);
                return (
                  <div
                    key={`${n}-${idx}`}
                    className="flex items-baseline px-1 py-[1px]"
                  >
                    <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                      ({idx + 1})
                    </span>

                    <span className="ml-2 flex flex-1 items-center">
                      <span className="mr-1 font-semibold text-slate-900">
                        {n}
                      </span>

                      {/* 🔹 밑줄 제거, O는 빨간색 볼드, 레이아웃 고정용 박스 */}
                      <span className="inline-flex h-4 w-[16px] items-center justify-center text-[11px] leading-none">
                        {showAnswers && prime ? (
                          <span className="font-bold text-red-600">O</span>
                        ) : null}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
