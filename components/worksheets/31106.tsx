// components/worksheets/31106.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "react-qr-code";
import katex from "katex";
import { UNIT_TREE } from "@/lib/unitTree";

type WorksheetProps = {
  showAnswers?: boolean;
  sheetCode: string;
};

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
      style={{ fontSize: "1em", lineHeight: "1" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// ───────── 공통 유틸 ─────────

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

// 1계수는 출력에서 제거(1√a 방지)
function coefSqrtTex(coef: number, rad: number): string {
  if (coef === 1) return `\\sqrt{${rad}}`;
  if (coef === -1) return `-\\sqrt{${rad}}`;
  return `${coef}\\sqrt{${rad}}`;
}

type Term = {
  rad: number;
  coef: number; // 양수
  sign: 1 | -1;
};

const RADS = [2, 3, 5, 6, 7, 10, 11, 13] as const;

function pickFrom<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.floor(rng() * arr.length);
  return arr[idx];
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function signToOpTex(sign: 1 | -1): string {
  return sign === 1 ? "+\\," : "-\\,";
}

function buildExpressionTex(terms: Term[]): string {
  return terms
    .map((t, i) => {
      const signedCoef = t.sign * t.coef;
      if (i === 0) return coefSqrtTex(signedCoef, t.rad);
      return `${signToOpTex(t.sign)}${coefSqrtTex(t.coef, t.rad)}`;
    })
    .join("\\,");
}

function simplifyAnswerMap(terms: Term[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const t of terms) {
    const v = (m.get(t.rad) ?? 0) + t.sign * t.coef;
    m.set(t.rad, v);
  }
  for (const [k, v] of [...m.entries()]) {
    if (v === 0) m.delete(k);
  }
  return m;
}

function buildAnswerTex(terms: Term[]): string {
  const m = simplifyAnswerMap(terms);
  if (m.size === 0) return "0";

  const items = [...m.entries()].sort((a, b) => a[0] - b[0]);

  return items
    .map(([rad, coef], i) => {
      if (i === 0) return coefSqrtTex(coef, rad);
      const op = coef > 0 ? "+\\," : "-\\,";
      return `${op}${coefSqrtTex(Math.abs(coef), rad)}`;
    })
    .join("\\,");
}

function nonZeroAnswer(terms: Term[]): boolean {
  return simplifyAnswerMap(terms).size > 0;
}

// ───────── 섹션 1: 제곱근의 덧셈/뺄셈 (12문제) ─────────

type AddSqrtProblem = {
  id: number;
  tex: string;
  answerTex: string;
};

function generateAddSqrtProblems(seed: number): AddSqrtProblem[] {
  const rng = mulberry32(seed + 60_000);
  const problems: AddSqrtProblem[] = [];
  const used = new Set<string>();

  function pushUnique(terms: Term[]) {
    const tex = buildExpressionTex(terms);
    const answerTex = buildAnswerTex(terms);
    const key = `${tex}=>${answerTex}`;
    if (used.has(key)) return false;
    used.add(key);
    problems.push({
      id: Math.floor(rng() * 1_000_000),
      tex,
      answerTex,
    });
    return true;
  }

  // 1~3: 2항, 같은 루트, 중복 허용, 답 0 금지
  while (problems.length < 3) {
    const rad = pickFrom(RADS, rng);
    const t1: Term = { rad, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 };
    const t2: Term = { rad, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 };
    const terms = [t1, t2];
    if (!nonZeroAnswer(terms)) continue;
    pushUnique(terms);
  }

  // 4번: 같은 루트, 3~4항
  while (problems.length < 4) {
    const rad = pickFrom(RADS, rng);
    const count = randInt(rng, 3, 4);
    const terms: Term[] = Array.from({ length: count }, () => ({
      rad,
      coef: randInt(rng, 1, 5),
      sign: rng() < 0.5 ? 1 : -1,
    }));
    if (!nonZeroAnswer(terms)) continue;
    pushUnique(terms);
  }

  // 5번: 같은 루트, 3항 고정
  while (problems.length < 5) {
    const rad = pickFrom(RADS, rng);
    const terms: Term[] = Array.from({ length: 3 }, () => ({
      rad,
      coef: randInt(rng, 1, 5),
      sign: rng() < 0.5 ? 1 : -1,
    }));
    if (!nonZeroAnswer(terms)) continue;
    pushUnique(terms);
  }

  // 6번: 같은 루트, 3항 고정
  while (problems.length < 6) {
    const rad = pickFrom(RADS, rng);
    const terms: Term[] = Array.from({ length: 3 }, () => ({
      rad,
      coef: randInt(rng, 1, 5),
      sign: rng() < 0.5 ? 1 : -1,
    }));
    if (!nonZeroAnswer(terms)) continue;
    pushUnique(terms);
  }

  // ✅ 7~12: 4항 고정, 루트 2종류, 각각 2개씩(총 4개)
  while (problems.length < 12) {
    let r1 = pickFrom(RADS, rng);
    let r2 = pickFrom(RADS, rng);
    if (r1 === r2) continue;

    const terms: Term[] = [
      { rad: r1, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 },
      { rad: r1, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 },
      { rad: r2, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 },
      { rad: r2, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 },
    ];

    // 섞기
    for (let i = terms.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = terms[i];
      terms[i] = terms[j];
      terms[j] = tmp;
    }

    if (!nonZeroAnswer(terms)) continue;
    pushUnique(terms);
  }

  return problems;
}

// ───────── 헤더 ─────────

function findHeaderFromSheetCode(sheetCode: string) {
  const contentCode = (sheetCode || "").split("-")[0] || "31106";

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
    contentTitle: "제곱근의 덧셈과 뺄셈",
  };
}

// ───────── 메인 컴포넌트 ─────────

export default function Page31106({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const problems1 = useMemo(() => {
    const seed = parseSeedFromCode(sheetCode);
    return generateAddSqrtProblems(seed);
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
            <div className="flex w-[25%] flex-col items-center justify-center border-r border-slate-300 pr-2 text-center">
              <div className="text-lg font-bold leading-tight">안녕수학</div>
            </div>

            <div className="flex w-[50%] flex-col justify-center px-3">
              <div className="text-xs text-slate-600">
                중학교 {gradeLabel} {semesterLabel}
              </div>
              <div className="text-sm font-semibold text-slate-800">{unitTitle}</div>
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
                    <QRCode value={qrUrl} size={48} style={{ width: "48px", height: "48px" }} />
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
          <section className="mb-10">
            <div className="mb-3 text-sm font-semibold">1. 다음을 계산하시오.</div>

            <div className="grid grid-cols-2 text-[12px]" style={{ rowGap: "65px" }}>
              {problems1.map((p, idx) => (
                <div key={p.id} className="flex h-full items-center px-1">
                  <span className="inline-block w-7 text-right text-[11px] text-slate-700">
                    ({idx + 1})
                  </span>
                  <span className="ml-2 flex flex-row items-center gap-4">
                    <LatexInline tex={p.tex} />
                    {showAnswers && (
                      <span className="text-[11px] font-bold text-red-600">
                        <LatexInline tex={p.answerTex} />
                      </span>
                    )}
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
