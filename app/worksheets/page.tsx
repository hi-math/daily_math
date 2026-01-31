// app/worksheets/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import WorksheetSelector from "@/components/WorksheetSelector";
import { WORKSHEET_MAP } from "@/components/worksheets";


function createSheetCode(contentCode: string): string {
  const rand = Math.floor(1000 + Math.random() * 9000); // 1000~9999
  return `${contentCode}-${rand}`;
}

export default function WorksheetPage() {
  const searchParams = useSearchParams();

  // 쿼리 파라미터
  const queryMode = searchParams.get("mode") ?? "";
  const querySheet = searchParams.get("sheet") ?? "";
  const queryCode = searchParams.get("code") ?? "";

  // sheet에서 앞부분 5자리 잘라 내용코드로 사용 (예: 11103-1679)
  const initialCode = (() => {
    if (queryCode) return queryCode;
    if (querySheet.includes("-")) return querySheet.split("-")[0];
    return "11103";
  })();

  const isFromQuerySheet = querySheet.length > 0;

  // code / showAnswers는 쿼리 기반으로 초기화
  const [code, setCode] = useState<string>(initialCode);
  const [showAnswers, setShowAnswers] = useState<boolean>(
    () => queryMode === "answer",
  );

  // sheetCode는 쿼리가 있으면 그 값, 없으면 "" 로 시작
  const [sheetCode, setSheetCode] = useState<string>(() => querySheet || "");

  // 첫 렌더 후(브라우저에서만) 쿼리가 없을 때 랜덤 sheetCode 생성
  useEffect(() => {
    if (isFromQuerySheet) return; // QR로 들어온 경우 그대로 유지
    if (sheetCode) return; // 이미 세팅된 경우 패스
    setSheetCode(createSheetCode(initialCode));
  }, [isFromQuerySheet, sheetCode, initialCode]);

  // 일반 모드에서 "내용(code)"가 바뀔 때마다 새 문제지 코드 생성
  useEffect(() => {
    if (isFromQuerySheet) return; // QR 모드에서는 고정
    setSheetCode(createSheetCode(code));
    setShowAnswers(false);
  }, [code, isFromQuerySheet]);

  useEffect(() => {
    document.title = "안녕수학";
  }, []);

  const Selected = useMemo(
    () => (code ? WORKSHEET_MAP[code] : undefined),
    [code],
  );

  // 🔹 툴바에서 사용할 콜백들
  const handlePrint = () => {
    window.print();
  };

  const handleToggleAnswers = () => {
    setShowAnswers((prev) => !prev);
  };

  const handleAnotherWorksheet = () => {
    // QR 모드에서는 다른 문제지 버튼을 비활성화하는 것도 고려할 수 있음
    if (isFromQuerySheet) return;
    setSheetCode(createSheetCode(code));
    setShowAnswers(false);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-4 print:m-0 print:max-w-none print:bg-white print:px-0 print:py-0">
      {/* 🔹 상단 툴바 (드롭다운 + 버튼) */}
      <WorksheetSelector
        selectedCode={code}
        onChangeCode={setCode}
        onPrint={handlePrint}
        onToggleAnswers={handleToggleAnswers}
        // QR로 들어온 경우에는 다른 문제지 비활성화를 위해 콜백을 넘기지 않음
        onAnother={isFromQuerySheet ? undefined : handleAnotherWorksheet}
        showAnswers={showAnswers}
      />

      {/* 🔹 실제 인쇄되는 학습지 영역 */}
      <div className="mt-4 flex justify-center print:m-0 print:p-0">
        {Selected ? (
          <Selected showAnswers={showAnswers} sheetCode={sheetCode} />
        ) : (
          <div className="text-sm text-slate-500">
            내용을 선택하면 학습지가 표시됩니다.
          </div>
        )}
      </div>
    </div>
  );
}
