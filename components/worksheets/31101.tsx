// components/worksheets/31101.tsx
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
        displayMode: false, // 인라인 수식
      }),
    [tex],
  );

  return (
    <span
      className="inline-block align-middle"
      style={{
        fontSize: "1em", // 항상 기본 크기
        lineHeight: "1",
      }}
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

// ───────────── 섹션1: 제곱근 계산 문제 ─────────────

type SqrtProblemKind = "integer" | "decimal" | "fraction";

type SqrtProblem = {
  id: number;
  kind: SqrtProblemKind;
  display: string; // 제곱수
  answer: string;  // 제곱근
};

// 정수 제곱 (2~20)
function createIntegerProblem(rng: () => number): SqrtProblem {
  const n = 2 + Math.floor(rng() * 19); // 2 ~ 20
  const square = n * n;
  return {
    id: Math.floor(rng() * 1_000_000),
    kind: "integer",
    display: String(square),
    answer: String(n),
  };
}

// 소수 제곱: 0.1~0.9, 1.1~1.6 (1.0 제외)
function createDecimalProblem(rng: () => number): SqrtProblem {
  const roots = [
    0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9,
    1.1, 1.2, 1.3, 1.4, 1.5, 1.6,
  ];
  const idx = Math.floor(rng() * roots.length);
  const root = roots[idx];
  const squareRaw = root * root;

  const isInt = Number.isInteger(squareRaw);
  const display = isInt ? String(squareRaw) : squareRaw.toFixed(2);
  const answer = root.toFixed(1);

  return {
    id: Math.floor(rng() * 1_000_000),
    kind: "decimal",
    display,
    answer,
  };
}

// 분수 제곱: (a/b)^2, 1≤a,b≤15, 서로소, a<b
function createFractionProblem(rng: () => number): SqrtProblem {
  let a = 1;
  let b = 2;

  for (let tries = 0; tries < 100; tries += 1) {
    a = 1 + Math.floor(rng() * 15);
    b = 1 + Math.floor(rng() * 15);

    if (b === 0) continue;
    if (a >= b) continue;
    if (gcd(a, b) !== 1) continue;

    break;
  }

  const num = a * a;
  const den = b * b;

  return {
    id: Math.floor(rng() * 1_000_000),
    kind: "fraction",
    display: `${num}/${den}`,
    answer: `${a}/${b}`,
  };
}

// TeX 표현 (섹션1 / 섹션3 공통 사용)
// 🔹 항상 \displaystyle \frac 사용 → 분자·분모 숫자 크기를 일반 숫자와 동일하게
function toDisplayTex(kind: SqrtProblemKind, display: string): string {
  if (kind === "fraction") {
    const [num, den] = display.split("/");
    return `\\displaystyle \\frac{${num}}{${den}}`;
  }
  return display;
}

function toAnswerTex(kind: SqrtProblemKind, answer: string): string {
  if (kind === "fraction") {
    const [a, b] = answer.split("/");
    return `\\displaystyle \\frac{${a}}{${b}}`;
  }
  return answer;
}

// 섹션1 문제 9개 생성
function generateSqrtProblems(seed: number): SqrtProblem[] {
  const rng = mulberry32(seed);

  const decimalCount = 1 + Math.floor(rng() * 2);   // 1 또는 2
  const fractionCount = 1 + Math.floor(rng() * 2);  // 1 또는 2
  const integerCount = 9 - decimalCount - fractionCount;

  const problems: SqrtProblem[] = [];
  const used = new Set<string>();

  const pushUnique = (creator: () => SqrtProblem, count: number) => {
    let created = 0;
    let safety = 0;

    while (created < count && safety < 200) {
      safety += 1;
      const p = creator();
      if (used.has(p.display)) continue;
      used.add(p.display);
      problems.push(p);
      created += 1;
    }
  };

  pushUnique(() => createDecimalProblem(rng), decimalCount);
  pushUnique(() => createFractionProblem(rng), fractionCount);
  pushUnique(() => createIntegerProblem(rng), integerCount);

  // 섞기
  for (let i = problems.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = problems[i];
    problems[i] = problems[j];
    problems[j] = tmp;
  }

  while (problems.length < 9) {
    const p = createIntegerProblem(rng);
    if (!used.has(p.display)) {
      used.add(p.display);
      problems.push(p);
    }
  }

  return problems.slice(0, 9);
}

// ───────────── 섹션2: 근호로 나타내기 ─────────────

type RadicalSign = "positive" | "negative" | "both";

type RadicalProblem = {
  id: number;
  kind: SqrtProblemKind;
  sign: RadicalSign;
  radicand: string; // 7, 1.9, 2/3
  label: string;    // 양의 제곱근, 음의 제곱근, 제곱근
  answer: string;   // LaTeX (루트 그대로)
};

function createIntegerRadicand(rng: () => number) {
  const n = 2 + Math.floor(rng() * 19);
  return { kind: "integer" as const, value: String(n) };
}

function createDecimalRadicand(rng: () => number) {
  const roots = [
    0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9,
    1.1, 1.2, 1.3, 1.4, 1.5, 1.6,
  ];
  const idx = Math.floor(rng() * roots.length);
  const v = roots[idx];
  return { kind: "decimal" as const, value: v.toFixed(1) };
}

function createFractionRadicand(rng: () => number) {
  let a = 1;
  let b = 2;

  for (let tries = 0; tries < 100; tries += 1) {
    a = 1 + Math.floor(rng() * 15);
    b = 1 + Math.floor(rng() * 15);
    if (b === 0) continue;
    if (a >= b) continue;
    if (gcd(a, b) !== 1) continue;
    break;
  }

  return { kind: "fraction" as const, value: `${a}/${b}` };
}

// 🔹 여기서도 항상 \displaystyle \frac 사용
function radicandToTex(kind: SqrtProblemKind, radicand: string): string {
  if (kind === "fraction") {
    const [a, b] = radicand.split("/");
    return `\\displaystyle \\frac{${a}}{${b}}`;
  }
  return radicand;
}

// 🔹 루트 안 버전도 동일하게 \displaystyle \frac 사용 (질문/정답 모양 일관성)
function radicandToRootInnerTex(
  kind: SqrtProblemKind,
  radicand: string,
): string {
  if (kind === "fraction") {
    const [a, b] = radicand.split("/");
    return `\\displaystyle \\frac{${a}}{${b}}`;
  }
  return radicand;
}

function buildRadicalAnswer(
  sign: RadicalSign,
  kind: SqrtProblemKind,
  radicand: string,
): string {
  const inner = radicandToRootInnerTex(kind, radicand);

  if (sign === "positive") return `\\sqrt{${inner}}`;
  if (sign === "negative") return `-\\sqrt{${inner}}`;
  return `\\pm\\sqrt{${inner}}`;
}

function generateRadicalProblems(seed: number): RadicalProblem[] {
  const rng = mulberry32(seed + 12345);

  const decimalCount = 1 + Math.floor(rng() * 2);
  const fractionCount = 1 + Math.floor(rng() * 2);
  const integerCount = 9 - decimalCount - fractionCount;

  const radicands: { kind: SqrtProblemKind; value: string }[] = [];
  const used = new Set<string>();

  const pushUnique = (
    creator: () => { kind: SqrtProblemKind; value: string },
    count: number,
  ) => {
    let created = 0;
    let safety = 0;
    while (created < count && safety < 200) {
      safety += 1;
      const r = creator();
      const key = `${r.kind}:${r.value}`;
      if (used.has(key)) continue;
      used.add(key);
      radicands.push(r);
      created += 1;
    }
  };

  pushUnique(() => createDecimalRadicand(rng), decimalCount);
  pushUnique(() => createFractionRadicand(rng), fractionCount);
  pushUnique(() => createIntegerRadicand(rng), integerCount);

  for (let i = radicands.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = radicands[i];
    radicands[i] = radicands[j];
    radicands[j] = tmp;
  }

  const signCycle: RadicalSign[] = ["positive", "negative", "both"];

  return radicands.slice(0, 9).map((r, idx) => {
    const sign = signCycle[idx % signCycle.length];
    const label =
      sign === "positive"
        ? "양의 제곱근"
        : sign === "negative"
        ? "음의 제곱근"
        : "제곱근";

    const answer = buildRadicalAnswer(sign, r.kind, r.value);

    return {
      id: seed * 1000 + idx,
      kind: r.kind,
      sign,
      radicand: r.value,
      label,
      answer,
    };
  });
}

// ───────────── 섹션3: 근호 없애기 문제 ─────────────

type RadicalEvalProblem = {
  id: number;
  questionTex: string; // 예: \sqrt{9}, -\sqrt{\frac{121}{16}}
  answerTex: string;   // 예: 3, -\frac{11}{4}, -1.5
};

function generateRadicalEvalProblems(seed: number): RadicalEvalProblem[] {
  const rng = mulberry32(seed + 54321);

  const decimalCount = 1 + Math.floor(rng() * 2);
  const fractionCount = 1 + Math.floor(rng() * 2);
  const integerCount = 9 - decimalCount - fractionCount;

  const baseProblems: SqrtProblem[] = [];
  const used = new Set<string>();

  const pushUnique = (creator: () => SqrtProblem, count: number) => {
    let created = 0;
    let safety = 0;
    while (created < count && safety < 200) {
      safety += 1;
      const p = creator();
      if (used.has(p.display)) continue;
      used.add(p.display);
      baseProblems.push(p);
      created += 1;
    }
  };

  pushUnique(() => createDecimalProblem(rng), decimalCount);
  pushUnique(() => createFractionProblem(rng), fractionCount);
  pushUnique(() => createIntegerProblem(rng), integerCount);

  // 섞기
  for (let i = baseProblems.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = baseProblems[i];
    baseProblems[i] = baseProblems[j];
    baseProblems[j] = tmp;
  }

  while (baseProblems.length < 9) {
    const p = createIntegerProblem(rng);
    if (!used.has(p.display)) {
      used.add(p.display);
      baseProblems.push(p);
    }
  }

  const selected = baseProblems.slice(0, 9);

  return selected.map((p, idx) => {
    // 문제: 루트 안 분수도 \displaystyle \frac
    const radicandTex = radicandToRootInnerTex(p.kind, p.display);
    const rootTex = toAnswerTex(p.kind, p.answer);

    const negative = rng() < 0.5;
    const questionTex = negative
      ? `-\\sqrt{${radicandTex}}`
      : `\\sqrt{${radicandTex}}`;
    const answerTex = negative ? `-${rootTex}` : rootTex;

    return {
      id: seed * 10_000 + idx,
      questionTex,
      answerTex,
    };
  });
}

// ───────────── 헤더 정보 ─────────────

function findHeaderFromSheetCode(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "11106";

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
    gradeLabel: "1학년",
    semesterLabel: "1학기",
    unitTitle: "제곱과 제곱근",
    contentTitle: "제곱근 계산 연습",
  };
}

// ───────────── 컴포넌트 본문 ─────────────

export default function Page11106({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const problems = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return generateSqrtProblems(seed);
  }, [sheetCode]);

  const radicalProblems = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return generateRadicalProblems(seed);
  }, [sheetCode]);

  const radicalEvalProblems = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return generateRadicalEvalProblems(seed);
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
    <div className="flex items-start justify_center bg-slate-100 py-4 print:bg-white print:py-0">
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
        <main className="mt-5 h-[calc(100%-80px)] print:mt-2 print:h-[calc(100%-80px)] pl-4">
          {/* 1. 제곱근 계산 */}
          <section className="mb-15">
            <div className="mb-3 text-sm font-semibold">
              1. 다음 수의 제곱근을 구하시오.
            </div>

            {problems.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div
                className="grid grid-cols-3 text-[12px]"
                style={{
                  rowGap: "32px",
                  gridTemplateRows: "repeat(3, 44px)",
                }}
              >
                {problems.map((p, idx) => {
                  const displayTex = toDisplayTex(p.kind, p.display);
                  const answerTex = toAnswerTex(p.kind, p.answer);

                  return (
                    <div
                      key={`${p.id}-${idx}`}
                      className="flex h-full items-center px-1"
                    >
                      <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                        ({idx + 1})
                      </span>

                      <span className="ml-2 flex flex-row items-center gap-3">
                        <span className="text-slate-900">
                          <LatexInline tex={displayTex} />
                        </span>

                        {showAnswers && (
                          <span className="inline-flex min-h-[18px] items-center text-[11px] font-bold text-red-600">
                            <LatexInline tex={answerTex} />
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. 근호로 나타내기 */}
          <section className="mb-15">
            <div className="mb-3 text-sm font-semibold">
              2. 다음을 근호를 사용하여 나타내시오.
            </div>

            {radicalProblems.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div
                className="grid grid-cols-3 text-[12px]"
                style={{
                  rowGap: "32px",
                  gridTemplateRows: "repeat(3, 44px)",
                }}
              >
                {radicalProblems.map((p, idx) => {
                  const radicandTex = radicandToTex(p.kind, p.radicand);

                  return (
                    <div
                      key={`${p.id}-${idx}`}
                      className="flex h-full items-center px-1"
                    >
                      <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                        ({idx + 1})
                      </span>

                      <span className="ml-2 flex flex-row items-center gap-3">
                        {/* 예: 7의 양의 제곱근 */}
                        <span className="text-slate-900">
                          <LatexInline tex={radicandTex} />
                          <span className="ml-1">의 {p.label}</span>
                        </span>

                        {showAnswers && (
                          <span className="inline-flex min-h-[18px] items-center text-[11px] font-bold text-red-600">
                            <LatexInline tex={p.answer} />
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3. 근호를 사용하지 않고 나타내기 */}
          <section className="mb-10">
            <div className="mb-3 text-sm font-semibold">
              3. 다음 수를 근호를 사용하지 않고 나타내시오.
            </div>

            {radicalEvalProblems.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div
                className="grid grid-cols-3 text-[12px]"
                style={{
                  rowGap: "32px",
                  gridTemplateRows: "repeat(3, 44px)",
                }}
              >
                {radicalEvalProblems.map((p, idx) => (
                  <div
                    key={`${p.id}-${idx}`}
                    className="flex h-full items-center px-1"
                  >
                    <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                      ({idx + 1})
                    </span>

                    <span className="ml-2 flex flex-row items-center gap-3">
                      {/* 문제: √9, -√36, √(121/16), -√2.25 */}
                      <span className="text-slate-900">
                        <LatexInline tex={p.questionTex} />
                      </span>

                      {/* 정답: 3, -6, 11/4, -1.5 */}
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
