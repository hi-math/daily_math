// components/worksheets/31103.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "react-qr-code";
import katex from "katex";
import { UNIT_TREE } from "@/lib/unitTree";

type WorksheetProps = {
  showAnswers?: boolean; // 정답지에서 true로 사용
  sheetCode: string;     // 부모에서 내려주는 문제지 코드 (시드 역할)
};

// ⚠ KaTeX CSS는 전역에서 한 번만 import 해줘야 한다.
// 예: app/layout.tsx 또는 app/globals.css 에서
// import "katex/dist/katex.min.css";

type LatexInlineProps = {
  tex: string;
};

function LatexInline({ tex }: LatexInlineProps) {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        throwOnError: false,
        displayMode: false,
      }),
    [tex],
  );

  return (
    <span
      className="inline-block align-middle"
      style={{
        fontSize: "1em",
        lineHeight: "1",
      }}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// ───────────── 공통 난수/도움 함수 ─────────────

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseSeedFromCode(code: string): number {
  if (!code) return 1;
  let h = 0;
  for (let i = 0; i < code.length; i += 1) {
    h = (h * 31 + code.charCodeAt(i)) >>> 0;
  }
  return h || 1;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function isPerfectSquare(n: number): boolean {
  if (n <= 0) return false;
  const r = Math.floor(Math.sqrt(n));
  return r * r === n;
}

// ───────────── 제곱근 곱셈 문제 생성 ─────────────

// 7번 이후에서 사용할 정수(radical) 후보: 2~15 중 완전제곱수 제외
const RADICAND_POOL = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15];

type IntRadicand = {
  kind: "int";
  value: number;
};

type FracRadicand = {
  kind: "frac";
  num: number;
  den: number;
};

type Radicand = IntRadicand | FracRadicand;

type RootMulProblem = {
  id: number;
  index: number;        // 1~30
  operands: Radicand[]; // 2개 또는 3개
  questionTex: string;
  answerTex: string;
};

// 정수×정수×정수에서 곱이 완전제곱수인 후보들
const INT_TRIPLE_SQUARES: [number, number, number][] = [
  [2, 3, 6],
  [2, 5, 10],
  [2, 6, 12],
  [2, 7, 14],
  [3, 5, 15],
  [3, 6, 8],
  [5, 8, 10],
  [5, 12, 15],
  [6, 8, 12],
  [6, 10, 15],
  [7, 8, 14],
];

function createIntRadicand(rng: () => number): IntRadicand {
  const idx = Math.floor(rng() * RADICAND_POOL.length);
  return {
    kind: "int",
    value: RADICAND_POOL[idx],
  };
}

// 기약분수 (분자<분모, 1~9 / 2~10)
function createFractionRadicand(rng: () => number): FracRadicand {
  let num = 1;
  let den = 2;

  for (let tries = 0; tries < 100; tries += 1) {
    num = 1 + Math.floor(rng() * 9); // 1~9
    den = 2 + Math.floor(rng() * 8); // 2~10
    if (num >= den) continue;
    const g = gcd(num, den);
    num /= g;
    den /= g;
    break;
  }

  return {
    kind: "frac",
    num,
    den,
  };
}

function radicandToTex(r: Radicand): string {
  if (r.kind === "int") {
    return `${r.value}`;
  }
  return `\\displaystyle \\frac{${r.num}}{${r.den}}`;
}

// 여러 근호 안 수들을 하나의 근호로 합치기
function combineRadicandsToRootTex(operands: Radicand[]): {
  radicandTex: string;
  numericValueTex: string | null;
} {
  let num = 1;
  let den = 1;

  operands.forEach((r) => {
    if (r.kind === "int") {
      num *= r.value;
    } else {
      num *= r.num;
      den *= r.den;
    }
  });

  const g = gcd(num, den);
  num /= g;
  den /= g;

  // 결과가 정확히 자연수이면 자연수로만 표시
  if (den === 1 && isPerfectSquare(num)) {
    const rootVal = Math.sqrt(num);
    return {
      radicandTex: `${num}`,
      numericValueTex: `${rootVal}`,
    };
  }

  if (den === 1) {
    return {
      radicandTex: `${num}`,
      numericValueTex: null,
    };
  }

  return {
    radicandTex: `\\displaystyle \\frac{${num}}{${den}}`,
    numericValueTex: null,
  };
}

function buildProblemFromOperands(
  index: number,
  seed: number,
  operands: Radicand[],
  requireInteger: boolean | null,
): RootMulProblem | null {
  const factorsTex = operands
    .map((r) => `\\sqrt{${radicandToTex(r)}}`)
    .join("\\times ");

  const { radicandTex, numericValueTex } = combineRadicandsToRootTex(
    operands,
  );

  const isInteger = numericValueTex !== null;

  if (requireInteger === true && !isInteger) return null;
  if (requireInteger === false && isInteger) return null;

  const answerTex = isInteger
    ? (numericValueTex as string)
    : `\\sqrt{${radicandTex}}`;

  return {
    id: seed * 1000 + index,
    index,
    operands,
    questionTex: factorsTex,
    answerTex,
  };
}

// 1~6번용: 서로 다른 정수 a,b 에 대해 ab = k^2 이 되도록 만드는 함수
// 각 루트 안의 수(a,b)는 완전제곱수 금지
function createPerfectSquareIntPair(
  rng: () => number,
  used: Set<string>,
): [number, number] {
  for (let tries = 0; tries < 500; tries += 1) {
    // 결과 루트 밖 정수 k를 4~15 범위에서 선택 (너무 크지 않게)
    const k = 4 + Math.floor(rng() * 12); // 4~15
    const square = k * k;

    const candidates: [number, number][] = [];
    for (let a = 2; a <= square / 2; a += 1) {
      if (square % a !== 0) continue;
      const b = square / a;
      if (a === b) continue; // 같은 수 곱하기 금지
      if (isPerfectSquare(a) || isPerfectSquare(b)) continue; // 루트 안 완전제곱수 금지

      const keyNorm = `${Math.min(a, b)},${Math.max(a, b)}`;
      if (used.has(keyNorm)) continue; // 1~6번 내에서 중복 회피

      candidates.push([a, b]);
    }

    if (candidates.length === 0) continue;

    const picked =
      candidates[Math.floor(rng() * candidates.length)] as [number, number];
    return picked;
  }

  // 안전장치(거의 도달 안 함)
  return [2, 8];
}

function generateRootMulProblems(seed: number): RootMulProblem[] {
  const rng = mulberry32(seed + 31103);
  const problems: RootMulProblem[] = [];

  let index = 1;

  // 중복 방지용 키들
  const usedIntPairs = new Set<string>();      // 정수×정수 (전체)
  const usedIntTriples = new Set<string>();    // 정수×정수×정수
  const usedIntFrac = new Set<string>();       // 정수×분수
  const usedFracPairs = new Set<string>();     // 분수×분수

  // ── 1~6 : 결과 자연수 & 서로 다른 정수×정수 6개 ──
  for (let k = 0; k < 6 && index <= 30; k += 1, index += 1) {
    let safety = 0;
    while (safety < 200) {
      safety += 1;
      const [aVal, bVal] = createPerfectSquareIntPair(rng, usedIntPairs);
      const key = `${Math.min(aVal, bVal)},${Math.max(aVal, bVal)}`;

      const operands: Radicand[] = [
        { kind: "int", value: aVal },
        { kind: "int", value: bVal },
      ];

      const p = buildProblemFromOperands(index, seed, operands, true);
      if (!p) continue;

      usedIntPairs.add(key);
      problems.push(p);
      break;
    }
  }

  // ── 7~12 : 결과 자연수가 아닌 정수×정수 6개 ──
  for (let k = 0; k < 6 && index <= 30; k += 1, index += 1) {
    let safety = 0;
    while (safety < 300) {
      safety += 1;
      const a = createIntRadicand(rng);
      const b = createIntRadicand(rng);
      const key = `${Math.min(a.value, b.value)},${Math.max(
        a.value,
        b.value,
      )}`;
      if (usedIntPairs.has(key)) continue;

      const operands: Radicand[] = [a, b];

      const p = buildProblemFromOperands(index, seed, operands, false);
      if (!p) continue; // 우연히 자연수가 되면 다시
      usedIntPairs.add(key);
      problems.push(p);
      break;
    }
  }

  // ── 13~18 : 정수×분수 6개 (결과 자연수 아님) ──
  for (let k = 0; k < 6 && index <= 30; k += 1, index += 1) {
    let safety = 0;
    while (safety < 300) {
      safety += 1;
      const a = createIntRadicand(rng);
      const f = createFractionRadicand(rng);
      const key = `${a.value}|${f.num}/${f.den}`;
      if (usedIntFrac.has(key)) continue;

      const operands: Radicand[] = [a, f];

      const p = buildProblemFromOperands(index, seed, operands, false);
      if (!p) continue;

      usedIntFrac.add(key);
      problems.push(p);
      break;
    }
  }

  // ── 19~24 : 분수×분수 6개 (결과 자연수 아님) ──
  for (let k = 0; k < 6 && index <= 30; k += 1, index += 1) {
    let safety = 0;
    while (safety < 300) {
      safety += 1;
      const f1 = createFractionRadicand(rng);
      const f2 = createFractionRadicand(rng);

      const p1 = `${f1.num}/${f1.den}`;
      const p2 = `${f2.num}/${f2.den}`;
      const pairSorted = [p1, p2].sort();
      const key = `${pairSorted[0]}|${pairSorted[1]}`;
      if (usedFracPairs.has(key)) continue;

      const operands: Radicand[] = [f1, f2];

      const p = buildProblemFromOperands(index, seed, operands, false);
      if (!p) continue;

      usedFracPairs.add(key);
      problems.push(p);
      break;
    }
  }

  // ── 25~30 : 세 수 곱(정수×정수×정수), 결과 자연수. 맨 뒤 배치 ──
  for (let k = 0; k < 6 && index <= 30; k += 1, index += 1) {
    let safety = 0;
    while (safety < 200) {
      safety += 1;
      const triple =
        INT_TRIPLE_SQUARES[
          Math.floor(rng() * INT_TRIPLE_SQUARES.length)
        ];
      const sorted = [...triple].sort((a, b) => a - b);
      const key = `${sorted[0]},${sorted[1]},${sorted[2]}`;
      if (usedIntTriples.has(key)) continue;

      const operands: Radicand[] = sorted.map((v) => ({
        kind: "int",
        value: v,
      }));

      const p = buildProblemFromOperands(index, seed, operands, true);
      if (!p) continue;

      usedIntTriples.add(key);
      problems.push(p);
      break;
    }
  }

  // index 순서대로 정렬 (안전장치)
  problems.sort((p, q) => p.index - q.index);
  return problems;
}

// ───────────── 헤더 정보 ─────────────

function findHeaderFromSheetCode(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "31103";

  for (const grade of UNIT_TREE) {
    for (const semester of grade.semesters) {
      for (const unit of semester.units) {
        const content = unit.contents.find((c) => c.code === contentCode);
        if (content) {
          return {
            gradeLabel: grade.label,
            semesterLabel: semester.label,
            unitTitle: unit.unitName,
            contentTitle: content.name,
          };
        }
      }
    }
  }

  return {
    gradeLabel: "3학년",
    semesterLabel: "1학기",
    unitTitle: "제곱근",
    contentTitle: "제곱근의 곱셈",
  };
}

// ───────────── 컴포넌트 본문 ─────────────

export default function Page31103({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const problems = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return generateRootMulProblems(seed);
  }, [sheetCode]);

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
              <div className="text-xs text-slate-600">{contentTitle}</div>
            </div>

            {/* 오른쪽: 이름/날짜/코드 + QR */}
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

        {/* 본문: 한 섹션에 30문제 */}
        <main className="mt-5 h-[calc(100%-80px)] print:mt-2 print:h-[calc(100%-80px)] pl-4">
          <section className="mb-4">
            <div className="mb-3 text-sm font-semibold">
              1. 다음을 계산하시오.
            </div>

            {problems.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div
                className="grid grid-cols-3 text-[12px]"
                style={{
                  rowGap: "55px", // 문제 줄 간격 55px
                }}
              >
                {problems.map((p) => (
                  <div
                    key={p.id}
                    className="flex h-full items-center px-1"
                  >
                    <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                      ({p.index})
                    </span>

                    <span className="ml-2 flex flex-row items-center gap-3">
                      <span className="text-slate-900">
                        <LatexInline tex={p.questionTex} />
                      </span>

                      {showAnswers && (
                        <span className="inline-flex min-h-[18px] items-center text-[11px] font-bold text-red-600">
                          <LatexInline tex={p.answerTex} />
                        </span>
                      )}
                    </span>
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
