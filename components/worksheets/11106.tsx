// components/worksheets/11106.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { UNIT_TREE } from "@/lib/unitTree";

type WorksheetProps = {
  showAnswers?: boolean; // 정답지에서 true로 사용
  sheetCode: string;     // 부모에서 내려주는 문제지 코드 (시드 역할)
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

// [섹션 1]에서 사용하는 소인수
const PRIMES = [2, 3, 5, 7] as const;
type Prime = (typeof PRIMES)[number];

type ExpMap = Record<Prime, number>;

type LcmProblem = {
  expsA: ExpMap;
  expsB: ExpMap;
  lcmExps: ExpMap;
};

// 섹션 2: 자연수 쌍 문제
type NumPairProblem = {
  a: number;
  b: number;
  lcm: number;
};

// 섹션 2에서 허용하는 소인수
const SEC2_PRIMES = [2, 3, 5, 7, 11, 13] as const;

type GenericExp = {
  p: number;
  e: number;
};

// rng로 [min, max] 범위의 정수
function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

// 정수 최대공약수
function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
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
            contentTitle: content.name,     // 보통 "05 최소공배수"에 해당
          };
        }
      }
    }
  }

  // 혹시 매칭 실패하면 기본값
  return {
    gradeLabel: "1학년",
    semesterLabel: "1학기",
    unitTitle: "1. 소인수분해",
    contentTitle: "05 최소공배수",
  };
}

// ───────────────── 섹션 1: 문제 생성 (최소공배수) ─────────────────

// 한 문제 생성 (두 수의 소인수 차이가 최소 3개)
// 지수 범위는 1~3으로 줄여서 숫자 크기 완화
function generateLcmProblem(rng: () => number): LcmProblem {
  const expsA: ExpMap = { 2: 0, 3: 0, 5: 0, 7: 0 };
  const expsB: ExpMap = { 2: 0, 3: 0, 5: 0, 7: 0 };

  // 사용할 소인수 3개 선택
  const shuffled = [...PRIMES];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  const [p0, p1, p2] = shuffled;

  const patternType = rng() < 0.5 ? "three-common" : "two-common-extra";

  if (patternType === "three-common") {
    // 세 소인수 모두 공통, 지수는 모두 서로 다르게 (3개 차이)
    const commons: Prime[] = [p0, p1, p2];
    commons.forEach((p) => {
      const eA = randInt(rng, 1, 3);
      let eB = randInt(rng, 1, 3);
      while (eB === eA) {
        eB = randInt(rng, 1, 3);
      }
      expsA[p] = eA;
      expsB[p] = eB;
    });
  } else {
    // 두 소인수 공통 + 한 소인수는 한 쪽만 (역시 차이 3개)
    const commons: Prime[] = [p0, p1];
    const extra: Prime = p2;
    const extraSide = rng() < 0.5 ? "A" : "B";

    commons.forEach((p) => {
      const eA = randInt(rng, 1, 3);
      let eB = randInt(rng, 1, 3);
      while (eB === eA) {
        eB = randInt(rng, 1, 3);
      }
      expsA[p] = eA;
      expsB[p] = eB;
    });

    if (extraSide === "A") {
      expsA[extra] = randInt(rng, 1, 3);
      expsB[extra] = 0;
    } else {
      expsB[extra] = randInt(rng, 1, 3);
      expsA[extra] = 0;
    }
  }

  // 최소공배수 지수 = max(eA, eB)
  const lcmExps: ExpMap = { 2: 0, 3: 0, 5: 0, 7: 0 };
  PRIMES.forEach((p) => {
    const e = Math.max(expsA[p], expsB[p]);
    lcmExps[p] = e > 0 ? e : 0;
  });

  return { expsA, expsB, lcmExps };
}

// 섹션1 전체 문제 6개 생성
function generateSection1(rng: () => number): LcmProblem[] {
  const probs: LcmProblem[] = [];
  for (let i = 0; i < 6; i += 1) {
    probs.push(generateLcmProblem(rng));
  }
  return probs;
}

// ───────────────── 섹션 2: 자연수 쌍 문제 생성 (최소공배수) ─────────────────

// 허용 소인수만 이용해 [min, max] 범위의 수를 하나 생성
// 규칙:
// - 최소 5개 이상의 소수 곱 (지수 합 ≥ 5)
// - 사용 소인수 종류 ≥ 2
// - 지수 제한(조금 줄임): 2≤5, 3≤3, 5≤2, 7≤2, 11≤1, 13≤1
// - 300 초과 수는 5의 배수
function generateAllowedNumber(
  rng: () => number,
  min: number,
  max: number,
  mustBeMultipleOf5: boolean,
): number {
  const EXP_LIMIT: Record<(typeof SEC2_PRIMES)[number], number> = {
    2: 5,
    3: 3,
    5: 2,
    7: 2,
    11: 1,
    13: 1,
  };

  while (true) {
    let n = 1;
    let totalExp = 0;
    let distinctCount = 0;

    SEC2_PRIMES.forEach((p) => {
      const eMax = EXP_LIMIT[p];
      const e = randInt(rng, 0, eMax); // 0이면 안 쓰는 소인수
      if (e > 0) {
        distinctCount += 1;
        totalExp += e;
        for (let k = 0; k < e; k += 1) {
          n *= p;
        }
      }
    });

    if (n < min || n > max) return generateAllowedNumber(rng, min, max, mustBeMultipleOf5); // 범위 벗어나면 다시
    if (totalExp < 5) return generateAllowedNumber(rng, min, max, mustBeMultipleOf5);
    if (distinctCount < 2) return generateAllowedNumber(rng, min, max, mustBeMultipleOf5);
    if (mustBeMultipleOf5 && n % 5 !== 0) return generateAllowedNumber(rng, min, max, mustBeMultipleOf5);
    if (n > 300 && n % 5 !== 0) return generateAllowedNumber(rng, min, max, mustBeMultipleOf5);

    return n;
  }
}

// 8문제 생성
// (1),(2): 두 수 모두 두 자리 수
// (3)~(5): 두 자리 수 + 세 자리 수 (혼합)
// (6)~(8): 세 자리 수 + 세 자리 수
// 최대공약수 1인 경우는 제외, 항상 작은 수가 앞에 오도록, 두 수가 같은 경우(a=b)는 버림
// LCM이 너무 커지면(예: 5000 초과) 다시 뽑음
function generateSection2(rng: () => number): NumPairProblem[] {
  const probs: NumPairProblem[] = [];

  for (let i = 0; i < 8; i += 1) {
    if (i < 2) {
      // (1),(2): 두 자리 + 두 자리
      while (true) {
        const aRaw = generateAllowedNumber(rng, 10, 99, false);
        const bRaw = generateAllowedNumber(rng, 10, 99, false);
        if (aRaw === bRaw) continue;

        const g = gcdInt(aRaw, bRaw);
        if (g <= 1) continue;

        const a = Math.min(aRaw, bRaw);
        const b = Math.max(aRaw, bRaw);
        const l = (a / g) * b;

        if (l > 5000) continue;

        probs.push({ a, b, lcm: l });
        break;
      }
    } else if (i < 5) {
      // (3)~(5): 두 자리 + 세 자리 (혼합)
      while (true) {
        const twoDigit = generateAllowedNumber(rng, 10, 99, false);
        const threeDigit = generateAllowedNumber(rng, 100, 999, false);

        const g = gcdInt(twoDigit, threeDigit);
        if (g <= 1) continue;

        const a = Math.min(twoDigit, threeDigit);
        const b = Math.max(twoDigit, threeDigit);
        if (a === b) continue;

        const l = (a / g) * b;
        if (l > 5000) continue;

        probs.push({ a, b, lcm: l });
        break;
      }
    } else {
      // (6)~(8): 세 자리 + 세 자리
      while (true) {
        const aRaw = generateAllowedNumber(rng, 100, 999, false);
        const bRaw = generateAllowedNumber(rng, 100, 999, false);
        if (aRaw === bRaw) continue;

        const g = gcdInt(aRaw, bRaw);
        if (g <= 1) continue;

        const a = Math.min(aRaw, bRaw);
        const b = Math.max(aRaw, bRaw);
        const l = (a / g) * b;

        if (l > 5000) continue;

        probs.push({ a, b, lcm: l });
        break;
      }
    }
  }

  return probs;
}

// 이 문제에서 실제로 쓰이는 소인수들만 추출 (≤3개)
function getPrimesUsed(expsA: ExpMap, expsB: ExpMap): Prime[] {
  const used: Prime[] = [];
  PRIMES.forEach((p) => {
    if (expsA[p] > 0 || expsB[p] > 0) {
      used.push(p);
    }
  });
  return used as Prime[];
}

// n → GenericExp[] (섹션2용, 2·3·5·7·11·13)
function factorizeNumber(n: number): GenericExp[] {
  const list: GenericExp[] = [];
  let remaining = n;
  SEC2_PRIMES.forEach((p) => {
    let e = 0;
    while (remaining % p === 0) {
      remaining /= p;
      e += 1;
    }
    if (e > 0) {
      list.push({ p, e });
    }
  });
  return list;
}

// 거듭제곱식 = 값 JSX (2^3 × 5 = 40 형태) — 섹션 2에서 사용
function renderPowEqualsValue(expList: GenericExp[]) {
  if (expList.length === 0) {
    return <span>1</span>;
  }

  let value = 1;
  expList.forEach(({ p, e }) => {
    for (let i = 0; i < e; i += 1) {
      value *= p;
    }
  });

  return (
    <span>
      {expList.map(({ p, e }, idx) => (
        <span key={`${p}-${idx}`} className="mr-1">
          {idx > 0 && <span className="mx-[2px]">×</span>}
          <span>{p}</span>
          {e > 1 && <sup>{e}</sup>}
        </span>
      ))}
      <span className="mx-1">=</span>
      <span>{value}</span>
    </span>
  );
}

// ───────────────── 렌더링 헬퍼 (섹션1 위/아래 줄) ─────────────────

const PRIME_CELL_WIDTH = "w-[32px]";
const TIMES_CELL_WIDTH = "w-[18px]";

type LayoutFlags = {
  isUsed: boolean[];
  timesAfter: boolean[];
  anyUsed: boolean;
};

// prime-slot 뒤에 ×를 찍을지 결정
function computeLayoutFlags(
  exps: ExpMap,
  primesUsed: Prime[],
): LayoutFlags {
  const isUsed = primesUsed.map((p) => exps[p] > 0);
  const anyUsed = isUsed.some(Boolean);
  const timesAfter = Array(primesUsed.length).fill(false);

  const visibleIndices: number[] = [];
  isUsed.forEach((flag, i) => {
    if (flag) visibleIndices.push(i);
  });

  // 사용된 소인수들 중 마지막을 제외한 것들의 "뒤"에 ×를 찍는다.
  for (let k = 0; k < visibleIndices.length - 1; k += 1) {
    const idx = visibleIndices[k];
    timesAfter[idx] = true;
  }

  return { isUsed, timesAfter, anyUsed };
}

// 한 줄(위/아래)의 거듭제곱 표현
// - 지수 1은 생략
// - ×는 항상 "왼쪽 소인수 뒤 칸"에 표시 (2 ×     5 형태)
function renderFactorRow(
  exps: ExpMap,
  primesUsed: Prime[],
  keyPrefix: string,
) {
  const { isUsed, timesAfter, anyUsed } = computeLayoutFlags(
    exps,
    primesUsed,
  );

  if (!anyUsed) {
    return <div className="h-[20px]" />;
  }

  return (
    <div className="flex h-[20px] items-baseline text-[12px] leading-tight">
      {primesUsed.map((p, idx) => {
        const e = exps[p];
        const hasThis = isUsed[idx];

        return (
          <React.Fragment key={`${keyPrefix}-${p}-${idx}`}>
            {/* 소인수 자리 */}
            <span
              className={`inline-flex ${PRIME_CELL_WIDTH} justify-center items-baseline`}
            >
              {hasThis ? (
                <>
                  <span>{p}</span>
                  {e > 1 && <sup>{e}</sup>}
                </>
              ) : null}
            </span>
            {/* 곱셈기호 자리 (항상 소인수 뒤) */}
            {idx < primesUsed.length - 1 && (
              <span
                className={`inline-flex ${TIMES_CELL_WIDTH} justify-center`}
              >
                {timesAfter[idx] ? "×" : null}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// 최소공배수 줄 (섹션1)
// - 위/아래 줄과 같은 그리드에 맞춰서 소인수 표시
// - 오른쪽에 "= 값" 추가
function renderLcmRow(
  lcmExps: ExpMap,
  primesUsed: Prime[],
  showAnswers: boolean,
  keyPrefix: string,
) {
  const { isUsed, timesAfter, anyUsed } = computeLayoutFlags(
    lcmExps,
    primesUsed,
  );

  // 값 계산
  let value = 1;
  PRIMES.forEach((p) => {
    const e = lcmExps[p];
    for (let i = 0; i < e; i += 1) {
      value *= p;
    }
  });

  return (
    <div
      className={`flex h-[20px] items-baseline text-[12px] leading-tight ${
        showAnswers && anyUsed ? "font-bold text-red-600" : ""
      }`}
    >
      {primesUsed.map((p, idx) => {
        const e = lcmExps[p];
        const hasThis = isUsed[idx];

        return (
          <React.Fragment key={`${keyPrefix}-lcm-${p}-${idx}`}>
            {/* 소인수 자리 */}
            <span
              className={`inline-flex ${PRIME_CELL_WIDTH} justify-center items-baseline`}
            >
              {showAnswers && hasThis ? (
                <>
                  <span>{p}</span>
                  {e > 1 && <sup>{e}</sup>}
                </>
              ) : null}
            </span>
            {/* 곱셈기호 자리 */}
            {idx < primesUsed.length - 1 && (
              <span
                className={`inline-flex ${TIMES_CELL_WIDTH} justify-center`}
              >
                {showAnswers && timesAfter[idx] ? "×" : null}
              </span>
            )}
          </React.Fragment>
        );
      })}

      {/* = 값 부분 (그리드 오른쪽, 위치 고정) */}
      <span className="ml-3 inline-flex items-baseline">
        {showAnswers && anyUsed ? (
          <>
            <span>=</span>
            <span className="ml-1">{value}</span>
          </>
        ) : null}
      </span>
    </div>
  );
}

// ───────────────── 컴포넌트 ─────────────────

export default function Page11105({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const { section1, section2 } = useMemo(() => {
    if (!sheetCode) {
      return {
        section1: [] as LcmProblem[],
        section2: [] as NumPairProblem[],
      };
    }
    const seed = parseSeedFromCode(sheetCode);
    const rng = mulberry32(seed);
    return {
      section1: generateSection1(rng),
      section2: generateSection2(rng),
    };
  }, [sheetCode]);

  // 🔹 헤더 텍스트: sheetCode → UNIT_TREE에서 찾아오기
  const { gradeLabel, semesterLabel, unitTitle, contentTitle } = useMemo(
    () => findHeaderFromSheetCode(sheetCode),
    [sheetCode],
  );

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
        {/* 헤더 */}
        <div
          className="mb-4 rounded-sm border border-slate-300 bg-slate-50 print:bg-slate-100"
          style={{ padding: "6px 8px" }}
        >
          <header className="flex h-[70px] items-stretch">
            <div className="flex w-[25%] flex-col items-center justify-center border-r border-slate-300 pr-2 text-center">
              <div className="text-lg font-bold leading-tight">
                안녕수학
              </div>
            </div>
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
          {/* 1번 섹션 */}
          <section className="mb-15">
            <div className="mb-6 text-sm font-semibold">
              1. 다음 두 수의 최소공배수를 구하시오.
            </div>
            {section1.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div className="grid grid-cols-2 gap-x-10 gap-y-8">
                {section1.map((prob, idx) => {
                  const primesUsed = getPrimesUsed(
                    prob.expsA,
                    prob.expsB,
                  );

                  return (
                    <div key={`q1-${idx + 1}`} className="px-1 py-1">
                      <div className="flex">
                        <span className="inline-block w-9 text-right text-[12px] font-semibold text-slate-700">
                          ({idx + 1})
                        </span>
                        <div className="ml-5 inline-flex flex-col">
                          {renderFactorRow(
                            prob.expsA,
                            primesUsed,
                            `q${idx + 1}-a`,
                          )}
                          <div className="h-2" />
                          {renderFactorRow(
                            prob.expsB,
                            primesUsed,
                            `q${idx + 1}-b`,
                          )}
                          <div className="my-[6px] inline-block border-t border-slate-500" />
                          {renderLcmRow(
                            prob.lcmExps,
                            primesUsed,
                            showAnswers,
                            `q${idx + 1}-l`,
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2번 섹션 */}
          <section>
            <div className="mb-3 text-sm font-semibold">
              2. 소인수분해를 이용하여 다음 두 수의 최소공배수를 구하시오.
            </div>
            {section2.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div className="grid grid-cols-2 gap-x-10 gap-y-20">
                {section2.map((prob, idx) => {
                  const lcmList = factorizeNumber(prob.lcm);
                  return (
                    <div key={`q2-${idx + 1}`} className="px-1 py-1">
                      <div className="flex items-center">
                        <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                          ({idx + 1})
                        </span>
                        <div className="ml-2 flex items-center text-[12px]">
                          <span>{prob.a}</span>
                          <span className="mx-1">,</span>
                          <span>{prob.b}</span>
                          <span className="ml-3 inline-flex min-w-[80px] justify-center text-[11px]">
                            {showAnswers ? (
                              <span className="font-bold text-red-600">
                                {renderPowEqualsValue(lcmList)}
                              </span>
                            ) : (
                              <span>&nbsp;</span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
