// components/worksheets/31102.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "react-qr-code";
import katex from "katex";
import { UNIT_TREE } from "@/lib/unitTree";

type WorksheetProps = {
  showAnswers?: boolean;
  sheetCode: string;
};

// ───────────── KaTeX 인라인 컴포넌트 ─────────────

function LatexInline({ tex }: { tex: string }) {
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
      style={{ fontSize: "1em", lineHeight: "1" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// ───────────── 공통 난수/유틸 ─────────────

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

function randomInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

// 분수는 항상 \displaystyle \frac – 31101 스타일
function fracTex(a: number, b: number): string {
  return `\\displaystyle \\frac{${a}}{${b}}`;
}

// 분자·분모 한 자리 자연수, 분모 1 금지, 기약분수
function randomSimpleFraction(rng: () => number): { a: number; b: number } {
  let a = 1;
  let b = 2;

  for (let tries = 0; tries < 200; tries += 1) {
    a = 1 + Math.floor(rng() * 9); // 1~9
    b = 2 + Math.floor(rng() * 8); // 2~9
    if (b >= 10) b = 9;
    if (a === b) continue; // 값 1 피하기
    if (gcd(a, b) !== 1) continue; // 기약분수
    break;
  }

  return { a, b };
}

// 분수일 때는 긴괄호, 나머지는 보통괄호
function wrapParen(body: string, big: boolean): string {
  return big ? `\\left(${body}\\right)` : `(${body})`;
}

// ───────────── 섹션 1: 제곱근을 제곱하는 문제 ─────────────
//
// (√a)^2, (-√a)^2, -(√a)^2, -(-√a)^2,
// √((-a)^2), -√((-a)^2)
//  - 양수 정수/소수는 루트 안에서 괄호 제거 (√6^2)
//  - 음수는 (-6)^2
//  - 분수는 \left( \frac{a}{b} \right)^2 형태

type RadicandKind = "integer" | "decimal" | "fraction";

type Radicand = {
  kind: RadicandKind;
  tex: string; // a, 0.7, \displaystyle \frac{a}{b}
  answerTex: string;
};

type S1Problem = {
  id: number;
  questionTex: string;
  answerTex: string;
};

function createRadicand(rng: () => number, kind: RadicandKind): Radicand {
  if (kind === "integer") {
    const n = 2 + Math.floor(rng() * 11); // 2~12
    return {
      kind,
      tex: String(n),
      answerTex: String(n),
    };
  }

  if (kind === "decimal") {
    const v = (Math.floor(rng() * 9) + 1) / 10; // 0.1~0.9
    return {
      kind,
      tex: v.toFixed(1),
      answerTex: v.toFixed(1),
    };
  }

  // fraction – 기약분수
  const { a, b } = randomSimpleFraction(rng);
  const t = fracTex(a, b);
  return {
    kind: "fraction",
    tex: t,
    answerTex: t,
  };
}

function generateSection1Problems(seed: number): S1Problem[] {
  const rng = mulberry32(seed + 101);
  const radicands: Radicand[] = [];

  // 분수/소수 4개 이상
  for (let i = 0; i < 4; i += 1) {
    const kind: RadicandKind = rng() < 0.5 ? "fraction" : "decimal";
    radicands.push(createRadicand(rng, kind));
  }

  // 나머지는 정수
  for (let i = 0; i < 5; i += 1) {
    radicands.push(createRadicand(rng, "integer"));
  }

  // 섞기
  for (let i = radicands.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = radicands[i];
    radicands[i] = radicands[j];
    radicands[j] = tmp;
  }

  const problems: S1Problem[] = [];

  radicands.slice(0, 9).forEach((r, idx) => {
    const useSqrtOfSquare = rng() < 0.5; // 그룹2 사용할지
    let questionTex = "";
    let sign: 1 | -1 = 1;

    if (!useSqrtOfSquare) {
      // 그룹 1: (√a)^2 류
      const patternType = Math.floor(rng() * 4); // 0~3
      const big = r.kind === "fraction";

      if (patternType === 0) {
        // (√a)^2
        const body = `\\sqrt{${r.tex}}`;
        const paren = wrapParen(body, big);
        questionTex = `${paren}^2`;
        sign = 1;
      } else if (patternType === 1) {
        // (-√a)^2
        const body = `-\\sqrt{${r.tex}}`;
        const paren = wrapParen(body, big);
        questionTex = `${paren}^2`;
        sign = 1;
      } else if (patternType === 2) {
        // -(√a)^2
        const body = `\\sqrt{${r.tex}}`;
        const paren = wrapParen(body, big);
        questionTex = `-${paren}^2`;
        sign = -1;
      } else {
        // -(-√a)^2
        const body = `-\\sqrt{${r.tex}}`;
        const paren = wrapParen(body, big);
        questionTex = `-${paren}^2`;
        sign = -1;
      }
    } else {
      // 그룹 2: √((-a)^2), -√((-a)^2)
      const innerNegative = rng() < 0.5; // 안쪽 부호
      const outerNegative = rng() < 0.5; // 바깥 부호

      let innerBase: string;

      if (r.kind === "fraction") {
        // 분수는 긴괄호
        const signedFrac = innerNegative ? `-${r.tex}` : r.tex;
        innerBase = wrapParen(signedFrac, true); // \left( ... \right)
      } else if (innerNegative) {
        // 정수/소수 음수는 (-6), (-0.7)
        innerBase = `(-${r.tex})`;
      } else {
        // 정수/소수 양수는 괄호 없이 6, 0.7
        innerBase = r.tex;
      }

      const radicand = `${innerBase}^2`;
      const sqrtPart = `\\sqrt{${radicand}}`;

      if (outerNegative) {
        questionTex = `-${sqrtPart}`;
        sign = -1;
      } else {
        questionTex = sqrtPart;
        sign = 1;
      }
    }

    const baseAnswer = r.answerTex;
    const answerTex = sign === 1 ? baseAnswer : `-${baseAnswer}`;

    problems.push({
      id: seed * 100 + idx,
      questionTex,
      answerTex,
    });
  });

  return problems;
}

// ───────────── 섹션 2: 근호가 있는 수의 크기 비교 ─────────────
//
// 분포:
//  - 루트 vs 루트: 3문제 (type 2)
//  - 정수 vs 루트: 5문제 (type 1)
//  - 분수 vs 루트: 7문제 (type 3)
// type3 조건: 양변 제곱 후 통분했을 때 분자 차이가 1~3

type CompareProblem = {
  id: number;
  leftTex: string;
  rightTex: string;
  sign: ">" | "<";
};

function isTooEasyDiff(a: number, b: number): boolean {
  return Math.abs(a - b) > 6;
}

// 유형 1: 정수 vs 루트(정수), 부호는 같게
function genType1(rng: () => number): CompareProblem {
  const intMag = randomInt(rng, 1, 10); // 1~10
  const sign = rng() < 0.5 ? 1 : -1;

  const intVal = sign * intMag;

  // intMag^2 주변에서 n 선택 (sqrt(n)이 intMag 근처)
  let n = intMag * intMag + randomInt(rng, -5, 5);
  if (n < 2) n = 2;

  const sqrtVal = sign * Math.sqrt(n);

  if (isTooEasyDiff(sqrtVal, intVal)) {
    return genType1(rng);
  }

  const leftIsRoot = rng() < 0.5;

  const leftTex = leftIsRoot
    ? `${sign === -1 ? "-" : ""}\\sqrt{${n}}`
    : String(intVal);
  const rightTex = leftIsRoot
    ? String(intVal)
    : `${sign === -1 ? "-" : ""}\\sqrt{${n}}`;

  const vL = leftIsRoot ? sqrtVal : intVal;
  const vR = leftIsRoot ? intVal : sqrtVal;

  return {
    id: randomInt(rng, 100000, 999999),
    leftTex,
    rightTex,
    sign: vL > vR ? ">" : "<",
  };
}

// 유형 2: 루트 vs 루트 (둘 다 같은 부호)
function genType2(rng: () => number): CompareProblem {
  let a = randomInt(rng, 2, 60);
  let b = randomInt(rng, 2, 60);

  if (a === b || Math.abs(a - b) > 30) {
    return genType2(rng);
  }

  const sign = rng() < 0.5 ? 1 : -1;

  const leftTex = sign === -1 ? `-\\sqrt{${a}}` : `\\sqrt{${a}}`;
  const rightTex = sign === -1 ? `-\\sqrt{${b}}` : `\\sqrt{${b}}`;

  const vL = sign * Math.sqrt(a);
  const vR = sign * Math.sqrt(b);

  return {
    id: randomInt(rng, 100000, 999999),
    leftTex,
    rightTex,
    sign: vL > vR ? ">" : "<",
  };
}

// ✅ 유형 3: √(분수) vs 분수
// 루트쪽:  √(s / a^2)
// 분수쪽:  p / a
// 양변 제곱 후:  s/a^2  vs  p^2/a^2  → 분모 a^2 같고, 분자 차이 |s - p^2| = 1~3
// 추가: p/a도 기약분수(gcd(p, a) = 1), s/a^2도 기약(gcd(s, a^2) = 1)
function genType3(rng: () => number): CompareProblem {
  let a: number;
  let p: number;
  let s: number;

  for (let tries = 0; tries < 300; tries += 1) {
    a = randomInt(rng, 2, 9); // 분모 a
    p = randomInt(rng, 1, a - 1); // p/a

    // p/a도 기약분수
    if (gcd(p, a) !== 1) continue;

    const p2 = p * p;
    const diff = randomInt(rng, 1, 3); // 분자 차이 1~3
    const plus = rng() < 0.5;

    s = plus ? p2 + diff : p2 - diff;

    // s는 1 이상 a^2-1 이하
    const a2 = a * a;
    if (s <= 0 || s >= a2) continue;

    // 루트 안 분수도 기약
    if (gcd(s, a2) !== 1) continue;

    // 여기까지 왔으면 조건 만족
    const fracRootNum = s;
    const fracRootDen = a2;
    const fracPlainNum = p;
    const fracPlainDen = a;

    const rootRadicandTex = fracTex(fracRootNum, fracRootDen);
    const rootTex = `\\sqrt{${rootRadicandTex}}`;
    const plainTex = fracTex(fracPlainNum, fracPlainDen);

    const rootVal = Math.sqrt(fracRootNum / fracRootDen);
    const plainVal = fracPlainNum / fracPlainDen;

    if (Math.abs(rootVal - plainVal) > 2) {
      continue;
    }

    const leftIsRoot = rng() < 0.5;

    const leftTex = leftIsRoot ? rootTex : plainTex;
    const rightTex = leftIsRoot ? plainTex : rootTex;

    const vL = leftIsRoot ? rootVal : plainVal;
    const vR = leftIsRoot ? plainVal : rootVal;

    return {
      id: randomInt(rng, 100000, 999999),
      leftTex,
      rightTex,
      sign: vL > vR ? ">" : "<",
    };
  }

  // fallback (매우 드문 경우)
  const { a: fa, b: fb } = randomSimpleFraction(rng);
  const fracRootNum = fa;
  const fracRootDen = fb * fb;
  const fracPlainNum = fa;
  const fracPlainDen = fb;

  const rootRadicandTex = fracTex(fracRootNum, fracRootDen);
  const rootTex = `\\sqrt{${rootRadicandTex}}`;
  const plainTex = fracTex(fracPlainNum, fracPlainDen);

  const rootVal = Math.sqrt(fracRootNum / fracRootDen);
  const plainVal = fracPlainNum / fracPlainDen;

  const leftIsRoot = rng() < 0.5;

  const leftTex = leftIsRoot ? rootTex : plainTex;
  const rightTex = leftIsRoot ? plainTex : rootTex;

  const vL = leftIsRoot ? rootVal : plainVal;
  const vR = leftIsRoot ? plainVal : rootVal;

  return {
    id: randomInt(rng, 100000, 999999),
    leftTex,
    rightTex,
    sign: vL > vR ? ">" : "<",
  };
}

function generateCompareProblems(seed: number): CompareProblem[] {
  const rng = mulberry32(seed + 30_000);
  const problems: CompareProblem[] = [];

  // 루트 vs 루트: 3문제
  for (let i = 0; i < 3; i += 1) {
    problems.push(genType2(rng));
  }

  // 정수 vs 루트: 5문제
  for (let i = 0; i < 5; i += 1) {
    problems.push(genType1(rng));
  }

  // 분수 vs 루트: 7문제
  for (let i = 0; i < 7; i += 1) {
    problems.push(genType3(rng));
  }

  // 섞기(문제 위치 랜덤)
  for (let i = problems.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = problems[i];
    problems[i] = problems[j];
    problems[j] = tmp;
  }

  return problems;
}

// ───────────── 헤더 ─────────────

function findHeader(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "31102";

  for (const grade of UNIT_TREE) {
    for (const semester of grade.semesters) {
      for (const unit of semester.units) {
        const c = unit.contents.find((ct) => ct.code === contentCode);
        if (c) {
          return {
            gradeLabel: grade.label,
            semesterLabel: semester.label,
            unitTitle: unit.unitName,
            contentTitle: c.name,
          };
        }
      }
    }
  }

  return {
    gradeLabel: "1학년",
    semesterLabel: "1학기",
    unitTitle: "제곱근",
    contentTitle: "제곱근 계산과 크기 비교",
  };
}

// ───────────── 컴포넌트 본문 ─────────────

export default function Page31102({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const seed = useMemo(() => parseSeedFromCode(sheetCode), [sheetCode]);

  const s1Problems = useMemo(
    () => generateSection1Problems(seed),
    [seed],
  );
  const compareProblems = useMemo(
    () => generateCompareProblems(seed),
    [seed],
  );

  const { gradeLabel, semesterLabel, unitTitle, contentTitle } = useMemo(
    () => findHeader(sheetCode),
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
              <div className="text-lg font-bold leading-tight">안녕수학</div>
            </div>

            <div className="flex w-[50%] flex-col justify-center px-3">
              <div className="text-xs text-slate-600">
                중학교 {gradeLabel} {semesterLabel}
              </div>
              <div className="text-sm font-semibold text-slate-800">
                {unitTitle}
              </div>
              <div className="text-xs text-slate-600">{contentTitle}</div>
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
        <main className="mt-5 h-[calc(100%-80px)] pl-4 print:mt-2 print:h-[calc(100%-80px)]">
          {/* 섹션 1 */}
          <section className="mb-12">
            <div className="mb-3 text-sm font-semibold">
              1. 다음 값을 구하시오.
            </div>

            <div className="grid grid-cols-3 gap-y-18 text-[12px]">
              {s1Problems.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center px-1"
                >
                  <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                    ({idx + 1})
                  </span>

                  <span className="ml-2 flex flex-row items-center gap-4">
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
          </section>

          {/* 섹션 2 */}
          <section>
            <div className="mb-3 text-sm font-semibold">
              2. 다음 두 수의 크기를 비교하시오.
            </div>

            <div className="grid grid-cols-3 gap-y-18 text-[12px]">
              {compareProblems.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center px-1"
                >
                  <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                    ({idx + 1})
                  </span>

                  <span className="ml-2 flex flex-row items-center gap-3">
                    <span className="text-slate-900">
                      <LatexInline tex={p.leftTex} />
                    </span>

                    {/* 가운데 동그라미 안에 부등호 (빨간색, 볼드) */}
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-400 text-[11px] font-bold text-red-600">
                      {showAnswers ? p.sign : ""}
                    </span>

                    <span className="text-slate-900">
                      <LatexInline tex={p.rightTex} />
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
