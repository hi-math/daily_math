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

// n = (k^2) * r 로 분해 (r은 square-free)
function splitSquare(n: number): { k: number; r: number } {
  let k = 1;
  let r = n;

  for (let p = 2; p * p <= r; p += 1) {
    const pp = p * p;
    while (r % pp === 0) {
      r /= pp;
      k *= p;
    }
  }
  return { k, r };
}

// 1계수는 출력에서 제거(1√a 방지)
function coefSqrtTex(coef: number, rad: number): string {
  if (rad === 1) return `${coef}`;
  if (coef === 1) return `\\sqrt{${rad}}`;
  if (coef === -1) return `-\\sqrt{${rad}}`;
  return `${coef}\\sqrt{${rad}}`;
}

type Term = {
  rad: number; // 표현용 루트 안 수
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

// 정답: 루트 단순화 + 동류항 결합 + 유리수 항 포함
function buildAnswerTex(terms: Term[]): string {
  const m = new Map<number, number>(); // rad(square-free) -> coef 합
  let rational = 0;

  for (const t of terms) {
    const { k, r } = splitSquare(t.rad);
    const signedCoef = t.sign * t.coef * k; // √(k^2*r)=k√r

    if (r === 1) rational += signedCoef;
    else m.set(r, (m.get(r) ?? 0) + signedCoef);
  }

  for (const [rad, coef] of [...m.entries()]) {
    if (coef === 0) m.delete(rad);
  }

  const parts: { rad: number; coef: number }[] = [];
  if (rational !== 0) parts.push({ rad: 1, coef: rational });

  const sqrtItems = [...m.entries()].sort((a, b) => a[0] - b[0]);
  for (const [rad, coef] of sqrtItems) parts.push({ rad, coef });

  if (parts.length === 0) return "0";

  return parts
    .map((p, i) => {
      if (i === 0) return coefSqrtTex(p.coef, p.rad);
      const op = p.coef > 0 ? "+\\," : "-\\,";
      return `${op}${coefSqrtTex(Math.abs(p.coef), p.rad)}`;
    })
    .join("\\,");
}

function nonZeroAnswer(terms: Term[]): boolean {
  return buildAnswerTex(terms) !== "0";
}

type Problem = {
  id: number;
  tex: string;
  answerTex: string;
};

function generateSection1Twenty(seed: number): Problem[] {
  const rng = mulberry32(seed + 60_000);
  const problems: Problem[] = [];
  const used = new Set<string>();

  function pushUnique(terms: Term[]) {
    if (!nonZeroAnswer(terms)) return false;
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

  // 1~3: 2항, 같은 루트
  while (problems.length < 3) {
    const rad = pickFrom(RADS, rng);
    const terms: Term[] = [
      { rad, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 },
      { rad, coef: randInt(rng, 1, 5), sign: rng() < 0.5 ? 1 : -1 },
    ];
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
    pushUnique(terms);
  }

  // 5~6: 같은 루트, 3항 고정
  while (problems.length < 6) {
    const rad = pickFrom(RADS, rng);
    const terms: Term[] = Array.from({ length: 3 }, () => ({
      rad,
      coef: randInt(rng, 1, 5),
      sign: rng() < 0.5 ? 1 : -1,
    }));
    pushUnique(terms);
  }

  // 7~20: 4항 고정, 루트 2종류, 각각 2개씩 (총 14문항)
  while (problems.length < 20) {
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
  const problems = useMemo(() => {
    const seed = parseSeedFromCode(sheetCode);
    return generateSection1Twenty(seed);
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
            <div className="mb-3 text-sm font-semibold">
              1. 다음을 계산하시오.
            </div>

            <div className="grid grid-cols-2 text-[12px]" style={{ rowGap: "65px" }}>
              {problems.map((p, idx) => (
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
