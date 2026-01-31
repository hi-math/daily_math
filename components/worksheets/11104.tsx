// components/worksheets/11104.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { UNIT_TREE } from "@/lib/unitTree";

type WorksheetProps = {
  showAnswers?: boolean; // 정답지에서 true로 사용
  sheetCode: string; // 부모에서 내려주는 문제지 코드 (시드 역할)
};

const CANDIDATES = [
  12, 18, 20, 24, 27, 30, 32, 36, 40, 42, 45, 48, 50, 54, 56, 60, 63, 64, 66,
  68, 70, 72, 75, 76, 78, 80, 81, 84, 88, 90, 92, 96, 98, 99, 100, 104, 105,
  108, 112, 120, 125, 126, 128, 130, 132, 135, 140, 144, 147, 150, 154, 160,
  162, 168, 169, 175, 176, 180, 189, 192, 196, 198, 200, 210, 216, 220, 224,
  225, 228, 231, 234, 240, 243, 245, 248, 250, 252, 256, 260, 264, 270, 272,
  275, 280, 288, 294, 300,
];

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

function pickRandomNumbers(seed: number, count: number): number[] {
  const rng = mulberry32(seed);
  const pool = [...CANDIDATES];
  const result: number[] = [];

  while (result.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const [val] = pool.splice(idx, 1);
    result.push(val);
  }

  return result;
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

// JSX로 2³ × 3² 렌더링
function renderFactorization(n: number) {
  const factors = factorizeToFactors(n);
  return factors.map((f, idx) => (
    <span key={`${f.base}-${idx}`}>
      {idx > 0 && <span className="mx-[1px]">×</span>}
      <span>
        {f.base}
        {f.exp > 1 && (
          <sup className="align-super text-[10px] leading-none">
            {f.exp}
          </sup>
        )}
      </span>
    </span>
  ));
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
            contentTitle: content.name,     // 예: "01 소인수분해"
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
    contentTitle: "소인수분해 연습",
  };
}

export default function Page11103({
  showAnswers = false,
  sheetCode,
}: WorksheetProps) {
  const numbers = useMemo(() => {
    if (!sheetCode) return [];
    const seed = parseSeedFromCode(sheetCode);
    return pickRandomNumbers(seed, 30).sort((a, b) => a - b);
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
            다음을 소인수분해 하시오.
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
                      <span className="ml-1 text-red-600">
                        = {renderFactorization(n)}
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
