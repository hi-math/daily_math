// components/worksheets/index.ts
// 워크시트 컴포넌트 레지스트리 — 새 학습지를 추가할 때 이 파일만 수정하면 됩니다.

import React from "react";

import Page11101 from "./11101";
import Page11102 from "./11102";
import Page11103 from "./11103";
import Page11104 from "./11104";
import Page11105 from "./11105";
import Page11106 from "./11106";
import Page31101 from "./31101";
import Page31102 from "./31102";
import Page31103 from "./31103";
import Page31104 from "./31104";
import Page31105 from "./31105";
import Page31106 from "./31106";

export type WorksheetComponent = React.ComponentType<{
  showAnswers?: boolean;
  sheetCode: string;
}>;

/** 코드 → 워크시트 컴포넌트 매핑. 새 학습지 추가 시 아래에 import + 한 줄만 추가. */
export const WORKSHEET_MAP: Record<string, WorksheetComponent> = {
  "11101": Page11101,
  "11102": Page11102,
  "11103": Page11103,
  "11104": Page11104,
  "11105": Page11105,
  "11106": Page11106,
  "31101": Page31101,
  "31102": Page31102,
  "31103": Page31103,
  "31104": Page31104,
  "31105": Page31105,
  "31106": Page31106,
};

/** 등록된 워크시트 코드 목록 (선택기 등에서 사용 가능) */
export const WORKSHEET_CODES = Object.keys(WORKSHEET_MAP);
