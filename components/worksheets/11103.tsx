// components/worksheets/11103.tsx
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

// n → [{base, exp}] 구조로 소인수분해
type PrimeFactor = { base: number; exp: number };

function factorizeToFactors(n: number): PrimeFactor[] {
  const factors: PrimeFactor[] = [];
  let x = n;
  let d = 2;

  while (d * d <= x) {
    let cnt = 0;
    while (x % d === 0) {
      cnt += 1;
      x /= d;
    }
    if (cnt > 0) {
      factors.push({ base: d, exp: cnt });
    }
    d += 1;
  }
  if (x > 1) {
    factors.push({ base: x, exp: 1 });
  }
  return factors;
}

// 소인수(서로 다른 소수들)만 추출
function getDistinctPrimeFactors(n: number): number[] {
  const factors = factorizeToFactors(n);
  return factors.map((f) => f.base);
}

// JSX로 소인수 나열: 2, 3, 5
function renderPrimeFactors(n: number) {
  const bases = getDistinctPrimeFactors(n);
  return bases.map((p, idx) => (
    <span key={`${n}-pf-${p}-${idx}`}>
      {idx > 0 && <span>, </span>}
      <span>{p}</span>
    </span>
  ));
}

// n이 소수인지 판별 (우리 factorization 특성 이용)
function isPrimeByFactors(n: number, factors: PrimeFactor[]): boolean {
  return factors.length === 1 && factors[0].exp === 1 && factors[0].base === n;
}

// n이 어떤 수의 거듭제곱인지 판정: n = a^k (k>=2)
function isPerfectPower(factors: PrimeFactor[]): boolean {
  if (factors.length === 0) return false;
  let g = 0;
  for (const f of factors) {
    g = g === 0 ? f.exp : gcd(g, f.exp);
  }
  return g >= 2;
}

function gcd(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return Math.abs(x);
}

// ───────────────── 헤더용: sheetCode → 단원/내용 찾기 ─────────────────

function findHeaderFromSheetCode(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "11103";

  for (const grade of UNIT_TREE) {
    for (const semester of grade.semesters) {
      for (const unit of semester.units) {
        const content = unit.contents.find((c) => c.code === contentCode);
        if (content) {
          return {
            gradeLabel: grade.label,        // "1학년"
            semesterLabel: semester.label,  // "1학기"
            unitTitle: unit.unitName,       // "1. 소인수분해"
            contentTitle: content.name,     // "자연수의 소인수 구하기" 등
          };
        }
      }
    }
  }

  // 매칭 실패 시 기본값
  return {
    gradeLabel: "1학년",
    semesterLabel: "1학기",
    unitTitle: "1. 소인수분해",
    contentTitle: "자연수의 소인수 구하기",
  };
}

// 문제용 숫자 생성 규칙 요약:
// (전역 후보 생성 시 적용)
// 1. 소수는 제외
// 2. 25 이상의 소인수 없음 (소인수 ≤ 23)
// 3. 20 이상의 소인수(여기선 23)는 최대 1개만 포함
// 5. n > 300이면, 5를 소인수로 포함하거나 perfect power여야 함
//
// 이후 출제 시:
// 4. 소인수가 1개인 수(거듭제곱) 4개 출제 (1~4번에 배치)
// 6. 1~20번 문제는 100 이하 숫자
function generateNumbersFromSeed(seed: number, count: number): number[] {
  const rng = mulberry32(seed);

  const ALL_CANDIDATES: number[] = [];
  const PRIME_POWER_CANDIDATES: number[] = [];

  // 2 ~ 1000까지 조건을 만족하는 숫자 미리 추출
  for (let n = 2; n <= 1000; n += 1) {
    const factors = factorizeToFactors(n);
    if (factors.length === 0) continue;

    // 1. 소수는 출제하지 않는다.
    if (isPrimeByFactors(n, factors)) continue;

    // 2. 25이상의 소인수가 나오지 않게 한다. → 소인수 ≤ 23
    if (factors.some((f) => f.base >= 25)) continue;

    // 3. 20이상의 소인수를 곱하지 않는다.
    //    → 20 이상 소인수(여기선 23) 개수가 2개 이상이면 제외
    const largeCount = factors.filter((f) => f.base >= 20).length;
    if (largeCount > 1) continue;

    // 5. 300이 넘는 수는 5를 소인수로 포함하거나 어떤 수의 거듭제곱이다.
    const has5 = factors.some((f) => f.base === 5);
    if (n > 300) {
      if (!has5 && !isPerfectPower(factors)) continue;
    }

    ALL_CANDIDATES.push(n);

    // 4번 규칙용: 소인수가 1개인 수(거듭제곱)
    if (factors.length === 1 && factors[0].exp >= 2) {
      PRIME_POWER_CANDIDATES.push(n);
    }
  }

  // 정렬 (안전하게 정렬해 두자)
  ALL_CANDIDATES.sort((a, b) => a - b);
  PRIME_POWER_CANDIDATES.sort((a, b) => a - b);

  const used = new Set<number>();
  const result: number[] = [];

  for (let i = 1; i <= count; i += 1) {
    const needPrimePower = i <= 4; // 1~4번은 소인수가 1개인 수
    const mustUnder100 = i <= 20; // 1~20번은 100 이하

    const poolBase = needPrimePower ? PRIME_POWER_CANDIDATES : ALL_CANDIDATES;

    let pool = poolBase.filter(
      (n) => !used.has(n) && (!mustUnder100 || n <= 100),
    );

    // 혹시 조건이 너무 빡세서 풀(pool)이 비면, 100 이하 조건을 한 번 완화
    if (pool.length === 0 && mustUnder100) {
      pool = poolBase.filter((n) => !used.has(n));
    }

    // 여전히 없으면 그냥 전체 후보에서 아무거나 (이 경우는 거의 없을 것)
    if (pool.length === 0) {
      pool = ALL_CANDIDATES.filter((n) => !used.has(n));
    }

    if (pool.length === 0) break; // 정말 후보가 없다면 중단

    const idx = Math.floor(rng() * pool.length);
    const chosen = pool[idx];

    used.add(chosen);
    result.push(chosen);
  }

  return result;
}

export default function Page11103({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const numbers = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return generateNumbersFromSeed(seed, 30).sort((a, b) => a - b);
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
        <main className="mt-5 h-[calc(100%-80px)] print:mt-2 print:h-[calc(100%-80px)] pl-4">
          <div className="mb-3 text-sm font-semibold">
            다음 자연수의 소인수를 구하시오.
          </div>
          {numbers.length === 0 ? (
            <div className="text-xs text-slate-400">문제 생성 중…</div>
          ) : (
            <div className="grid h-full grid-cols-3 gap-y-[2px] text-[12px] leading-tight">
              {numbers.map((n, idx) => (
                <div
                  key={`${n}-${idx}`}
                  className="flex items-baseline px-1 py-[1px]"
                >
                  <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                    ({idx + 1})
                  </span>

                  <span className="ml-2 font-semibold">
                    <span className="text-slate-900">{n}</span>
                    {showAnswers && (
                      <span className="ml-3 font-bold text-red-600">
                        {renderPrimeFactors(n)}
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
