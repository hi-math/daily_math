// components/worksheets/11102.tsx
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

const PRIMES = [2, 3, 5, 7, 11] as const;

type PowExpr = {
  bases: number[]; // 소인수들 (정렬된)
  exps: number[]; // 각 소인수의 지수
  factors?: number[]; // 곱셈식에 쓸 순서(섞인 배열)
};

// rng로 [min, max] 범위의 정수
function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

// rng로 소인수 k개 뽑기 (중복 없이, 오름차순)
function pickPrimes(rng: () => number, count: number): number[] {
  const pool = [...PRIMES];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

// 하나의 거듭제곱 표현 생성
function makePowExpr(
  rng: () => number,
  numPrimes: number,
  minExp: number,
  maxExp: number,
  biasHigh = false,
): PowExpr {
  const bases = pickPrimes(rng, numPrimes);
  const exps = bases.map(() => {
    if (!biasHigh) {
      return randInt(rng, minExp, maxExp);
    }
    const r = rng();
    if (maxExp === minExp) return maxExp;
    if (maxExp === 4 && minExp <= 3 && r < 0.7) {
      return 4;
    }
    return randInt(rng, minExp, maxExp);
  });
  return { bases, exps };
}

// expr → 곱셈 인수 배열
function makeFactors(expr: PowExpr): number[] {
  const factors: number[] = [];
  expr.bases.forEach((b, i) => {
    const e = expr.exps[i];
    for (let k = 0; k < e; k += 1) {
      factors.push(b);
    }
  });
  return factors;
}

// in-place shuffle
function shuffle<T>(rng: () => number, arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

// JSX: 거듭제곱 표현 (예: 2^3 × 3^2)
function renderPow(expr: PowExpr) {
  return (
    <span>
      {expr.bases.map((b, i) => (
        <span key={`${b}-${i}`} className="mr-1">
          <span>{b}</span>
          <sup>{expr.exps[i]}</sup>
          {i < expr.bases.length - 1 && <span className="mx-[2px]">×</span>}
        </span>
      ))}
    </span>
  );
}

// JSX: 곱셈 표현 (예: 2 × 2 × 2 × 3 × 3)
// expr.factors가 있으면 그 순서를 사용, 없으면 기본 오름차순
function renderProduct(expr: PowExpr) {
  const factors = expr.factors ?? makeFactors(expr);

  return (
    <span>
      {factors.map((f, idx) => (
        <span key={`${f}-${idx}`}>
          {idx > 0 && <span className="mx-[2px]">×</span>}
          <span>{f}</span>
        </span>
      ))}
    </span>
  );
}

// ───────────────── 헤더용: sheetCode → 단원/내용 찾기 ─────────────────

function findHeaderFromSheetCode(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "11102";

  for (const grade of UNIT_TREE) {
    for (const semester of grade.semesters) {
      for (const unit of semester.units) {
        const content = unit.contents.find((c) => c.code === contentCode);
        if (content) {
          return {
            gradeLabel: grade.label,        // "1학년"
            semesterLabel: semester.label,  // "1학기"
            unitTitle: unit.unitName,       // "1. 소수와 합성수"
            contentTitle: content.name,     // "수의 곱을 거듭제곱으로 나타내기" 등
          };
        }
      }
    }
  }

  // 매칭 실패 시 기본값 (현재 하드코딩돼 있던 텍스트 기준)
  return {
    gradeLabel: "1학년",
    semesterLabel: "1학기",
    unitTitle: "1. 소수와 합성수",
    contentTitle: "수의 곱을 거듭제곱으로 나타내기",
  };
}

export default function Page11102({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  // 문제 생성
  const { section1, section2 } = useMemo(() => {
    if (!sheetCode) {
      return {
        section1: [] as PowExpr[],
        section2: [] as PowExpr[],
      };
    }

    const seed = parseSeedFromCode(sheetCode);
    const rng = mulberry32(seed);

    // 🔹 1번 영역: 거듭제곱 → 곱셈 (10문제)
    const s1: PowExpr[] = [];

    // 1~3번: 소인수 1개, 지수 2~4
    for (let i = 0; i < 3; i += 1) {
      s1.push(makePowExpr(rng, 1, 2, 4));
    }

    // 4~7번: 소인수 2개, 지수 2~4
    for (let i = 0; i < 4; i += 1) {
      s1.push(makePowExpr(rng, 2, 2, 4));
    }

    // 8~10번: 소인수 3개, 지수 2~3
    for (let i = 0; i < 3; i += 1) {
      s1.push(makePowExpr(rng, 3, 2, 3));
    }

    // 🔹 2번 영역: 곱셈 → 거듭제곱 (10문제, 곱셈 개수 ≤ 10)
    const s2: PowExpr[] = [];
    for (let i = 0; i < 10; i += 1) {
      let numPrimes: number;
      let minExp = 2;
      let maxExp = 4;
      let biasHigh = false;

      if (i < 2) {
        // 1~2번: 소인수 1개
        numPrimes = 1;
        minExp = 2;
        maxExp = 3;
      } else if (i < 6) {
        // 3~6번: 소인수 2개
        numPrimes = 2;
        minExp = 2;
        maxExp = 3;
      } else {
        // 7~10번: 소인수 3개, 지수 크게
        numPrimes = 3;
        minExp = 3;
        maxExp = 4;
        biasHigh = true;
      }

      let expr: PowExpr;
      while (true) {
        expr = makePowExpr(rng, numPrimes, minExp, maxExp, biasHigh);
        const totalFactors = expr.exps.reduce((a, b) => a + b, 0);
        if (totalFactors <= 10) break;
      }

      // 기본 factors
      const factors = makeFactors(expr);

      // ⭐ (5),(6),(9),(10) → 인수 순서를 섞어서 출제 (index 4,5,8,9)
      if (i === 4 || i === 5 || i === 8 || i === 9) {
        shuffle(rng, factors);
      }

      s2.push({ ...expr, factors });
    }

    return { section1: s1, section2: s2 };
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

        {/* 본문 */}
        <main className="mt-5 h-[calc(100%-80px)] print:mt-2 print:h-[calc(100%-80px)] pl-4 pr-2 text-[12px] leading-tight">
          {/* 1번 영역: 거듭제곱 → 곱셈 */}
          <section className="mb-6">
            <div className="mb-2 text-sm font-semibold">
              1. 다음을 곱셈기호를 사용하여 나타내시오.
            </div>
            {section1.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div className="grid grid-cols-2 gap-y-6">
                {section1.map((expr, idx) => (
                  <div
                    key={`s1-${idx}`}
                    className={`flex items-center px-1 py-3 ${
                      idx >= 2 ? "mt-4" : ""
                    }`}
                  >
                    <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                      ({idx + 1})
                    </span>
                    <div className="ml-2 flex flex-1 items-center justify-start">
                      <span className="mr-3">{renderPow(expr)}</span>
                      {showAnswers && (
                        <span className="text-[11px] font-bold text-red-600">
                          {renderProduct(expr)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2번 영역: 곱셈 → 거듭제곱 */}
          <section>
            <div className="mb-2 text-sm font-semibold">
              2. 다음을 거듭제곱으로 나타내시오.
            </div>
            {section2.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div className="grid grid-cols-2 gap-y-6">
                {section2.map((expr, idx) => (
                  <div
                    key={`s2-${idx}`}
                    className={`flex items-center px-1 py-3 ${
                      idx >= 2 ? "mt-4" : ""
                    }`}
                  >
                    {/* 문제 번호 */}
                    <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                      ({idx + 1})
                    </span>

                    {/* 문제 + 정답(옵션) */}
                    <div className="ml-2 flex flex-1 items-center justify-start">
                      {/* 곱셈식 문제 */}
                      <span className="mr-3">{renderProduct(expr)}</span>

                      {/* 정답: 거듭제곱, 빨간 볼드 */}
                      {showAnswers && (
                        <span className="text-[11px] font-bold text-red-600">
                          {renderPow(expr)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
