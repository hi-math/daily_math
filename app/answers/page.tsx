// app/answer/page.tsx
"use client";

import React, { useMemo, useState } from "react";
import WorksheetSelector from "@/components/WorksheetSelector";
import Page11103 from "@/components/worksheets/11104";

type WorksheetProps = {
  showAnswers?: boolean;
  sheetCode: string;
};

type WorksheetComponent = React.ComponentType<WorksheetProps>;

const COMPONENT_MAP: Record<string, WorksheetComponent> = {
  "11103": Page11103,
};

function createSheetCode(contentCode: string): string {
  // 정답 페이지에서는 굳이 랜덤 안 써도 되면 이렇게 고정 규칙으로
  return `${contentCode}-ANS`;
}

export default function AnswerPage() {
  // ✅ 항상 string
  const [code, setCode] = useState<string>("11103");

  // 선택된 코드에 따라 sheetCode도 매번 다시 만듦 (필요하면 나중에 쿼리 연동 가능)
  const sheetCode = useMemo(() => createSheetCode(code), [code]);

  const Selected = useMemo(
    () => (code ? COMPONENT_MAP[code] : undefined),
    [code],
  );

  return (
    <div className="space-y-6 p-6">
      {/* 위쪽 선택 영역 (인쇄 시 숨김) */}
      <div className="print:hidden">
        <WorksheetSelector
          selectedCode={code}
          onChangeCode={setCode}
          // 정답 페이지에선 버튼 안 써도 되면 생략
        />
      </div>

      {/* 아래쪽 정답 학습지 영역 */}
      <div className="mt-4 flex justify-center">
        {Selected ? (
          <Selected showAnswers sheetCode={sheetCode} />
        ) : (
          <div className="text-sm text-slate-500">
            내용을 선택하면 정답지가 표시됩니다.
          </div>
        )}
      </div>
    </div>
  );
}
