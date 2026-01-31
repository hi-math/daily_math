// components/worksheets/31104.tsx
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

function isPerfectSquare(n: number): boolean {
  if (n <= 0) return false;
  const r = Math.floor(Math.sqrt(n));
  return r * r === n;
}

function isSquareFree(n: number): boolean {
  if (n <= 0) return false;
  for (let d = 2; d * d <= n; d += 1) {
    const d2 = d * d;
    if (n % d2 === 0) return false;
  }
  return true;
}


const TEX_SQRT_A = "\\sqrt{a}";
const TEX_MINUS_SQRT_A = "-\\sqrt{a}";
const TEX_A_SQRT_B = "a\\sqrt{b}";

// ───────────── 섹션1: a√b → ±√(a²b) ─────────────

type ToSingleRootProblem = {
  id: number;
  a: number;
  b: number;
  sign: 1 | -1;
};

function generateToSingleRootProblems(seed: number, count = 12): ToSingleRootProblem[] {
  const rng = mulberry32(seed);
  const problems: ToSingleRootProblem[] = [];
  const used = new Set<string>();

  while (problems.length < count) {
    // 먼저 b 선택 (2~15, square-free)
    const b = 2 + Math.floor(rng() * 14); // 2 ~ 15
    if (!isSquareFree(b)) continue;

    // b가 11 이상이면 a는 2 또는 3만, 아니면 2~9
    let a: number;
    if (b >= 11) {
      a = 2 + Math.floor(rng() * 2); // 2 또는 3
    } else {
      a = 2 + Math.floor(rng() * 8); // 2 ~ 9
    }

    const key = `${a}-${b}`;
    if (used.has(key)) continue;
    used.add(key);

    const sign: 1 | -1 = rng() < 0.4 ? -1 : 1;

    problems.push({
      id: seed * 1000 + problems.length,
      a,
      b,
      sign,
    });
  }

  // 최소 한 문제는 음수로
  if (!problems.some((p) => p.sign === -1) && problems.length > 0) {
    problems[0] = { ...problems[0], sign: -1 };
  }

  return problems;
}


// ───────────── 섹션2: √(k²b) → k√b (b는 square-free) ─────────────

type ToOutsideRootProblem = {
  id: number;
  radicand: number; // 근호 안의 수
  k: number;        // 근호 밖으로 나오는 수
  b: number;        // 근호 안에 남는 수 (square-free)
};

function generateToOutsideRootProblems(seed: number, count = 12): ToOutsideRootProblem[] {
  const rng = mulberry32(seed + 1234);
  const problems: ToOutsideRootProblem[] = [];
  const used = new Set<number>();

  while (problems.length < count) {
    const k = 2 + Math.floor(rng() * 8);   // 2 ~ 9
    const b = 2 + Math.floor(rng() * 19);  // 2 ~ 20

    // b가 square-free 가 아니면 제외
    if (!isSquareFree(b)) continue;

    const radicand = k * k * b;

    // radicand가 너무 크지 않도록 200 이하로 제한 (필요시 조정 가능)
    if (radicand > 200) continue;

    if (used.has(radicand)) continue;
    used.add(radicand);

    problems.push({
      id: seed * 2000 + problems.length,
      radicand,
      k,
      b,
    });
  }

  return problems;
}

// ───────────── 헤더 정보 ─────────────

function findHeaderFromSheetCode(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "31104";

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

  // UNIT_TREE에 아직 등록되지 않은 경우 기본값
  return {
    gradeLabel: "3학년",
    semesterLabel: "1학기",
    unitTitle: "제곱근과 실수",
    contentTitle: "근호의 성질 연습",
  };
}

// ───────────── 컴포넌트 본문 ─────────────

export default function Page31104({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const toSingleRootProblems = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return generateToSingleRootProblems(seed, 12);
  }, [sheetCode]);

  const toOutsideRootProblems = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return generateToOutsideRootProblems(seed, 12);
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
        {/* 헤더 박스 */}
        <div
          className="mb-4 rounded-sm border border-slate-300 bg-slate-50 print:bg-slate-100"
          style={{ padding: "6px 8px" }}
        >
          <header className="flex h-[70px] items-stretch">
            {/* 왼쪽: 로고 */}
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

        {/* 본문 */}
        <main className="mt-5 h-[calc(100%-80px)] print:mt-2 print:h-[calc(100%-80px)] pl-4">
          {/* 1. ±루트 a 꼴로 나타내기 (a√b → ±√(a²b)) */}
          <section className="mb-10">
            <div className="mb-3 flex items-center gap-1 text-sm font-semibold">
            <span>1. 다음을</span>
            <span className="mx-1">
                <LatexInline tex={TEX_SQRT_A} />
            </span>
            <span>또는</span>
            <span className="mx-1">
                <LatexInline tex={TEX_MINUS_SQRT_A} />
            </span>
            <span>의 꼴로 나타내시오.</span>
            </div>

            {toSingleRootProblems.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div
                className="grid grid-cols-3 text-[12px]"
                style={{
                  rowGap: "56px", // gap-14 정도
                  gridTemplateRows: "repeat(4, 44px)",
                }}
              >
                {toSingleRootProblems.map((p, idx) => {
                  const signPrefix = p.sign === -1 ? "-" : "";
                  const questionTex = `${signPrefix}${p.a}\\sqrt{${p.b}}`;
                  const answerTex = `${signPrefix}\\sqrt{${p.a * p.a * p.b}}`;

                  return (
                    <div
                      key={p.id}
                      className="flex h-full items-center px-1"
                    >
                      <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                        ({idx + 1})
                      </span>

                      <span className="ml-2 flex flex-row items-center gap-3">
                        <span className="text-slate-900">
                          <LatexInline tex={questionTex} />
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

          {/* 2. a루트b 꼴로 나타내기 (√a → a√b, b는 square-free) */}
          <section className="mb-10">
            <div className="mb-3 flex items-center gap-1 text-sm font-semibold">
            <span>2. 다음을</span>
            <span className="mx-1">
                <LatexInline tex={TEX_A_SQRT_B} />
            </span>
            <span>의 꼴로 나타내시오.</span>
            </div>

            {toOutsideRootProblems.length === 0 ? (
              <div className="text-xs text-slate-400">문제 생성 중…</div>
            ) : (
              <div
                className="grid grid-cols-3 text-[12px]"
                style={{
                  rowGap: "56px", // gap-14 정도
                  gridTemplateRows: "repeat(4, 44px)",
                }}
              >
                {toOutsideRootProblems.map((p, idx) => {
                  const questionTex = `\\sqrt{${p.radicand}}`;
                  const answerTex = `${p.k}\\sqrt{${p.b}}`;

                  return (
                    <div
                      key={p.id}
                      className="flex h-full items-center px-1"
                    >
                      <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                        ({idx + 1})
                      </span>

                      <span className="ml-2 flex flex-row items-center gap-3">
                        <span className="text-slate-900">
                          <LatexInline tex={questionTex} />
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
        </main>
      </div>
    </div>
  );
}
