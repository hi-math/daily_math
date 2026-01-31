// components/WorksheetSelector.tsx
"use client";

import React, { useMemo, useState } from "react";
import {
  UNIT_TREE,
  type GradeNode,
  type SemesterNode,
  type UnitNode,
  type ContentNode,
} from "@/lib/unitTree";

type WorksheetSelectorProps = {
  selectedCode: string;
  onChangeCode: (code: string) => void;
  onPrint?: () => void;
  onToggleAnswers?: () => void;
  onAnother?: () => void;
  showAnswers?: boolean;
};

function getInitialSelection() {
  const firstGrade = UNIT_TREE[0];
  const firstSemester = firstGrade?.semesters[0];
  const firstUnit = firstSemester?.units[0];
  const firstContent = firstUnit?.contents[0];

  return {
    gradeValue: firstGrade?.value ?? "",
    semesterValue: firstSemester?.value ?? "",
    unitName: firstUnit?.unitName ?? "",
    contentCode: firstContent?.code ?? "",
  };
}

export default function WorksheetSelector({
  selectedCode,
  onChangeCode,
  onPrint,
  onToggleAnswers,
  onAnother,
  showAnswers,
}: WorksheetSelectorProps) {
  const initial = useMemo(getInitialSelection, []);

  const [gradeValue, setGradeValue] = useState(initial.gradeValue);
  const [semesterValue, setSemesterValue] = useState(initial.semesterValue);
  const [unitName, setUnitName] = useState(initial.unitName);

  const grade: GradeNode | undefined = useMemo(
    () => UNIT_TREE.find((g) => g.value === gradeValue),
    [gradeValue],
  );

  const semester: SemesterNode | undefined = useMemo(
    () => grade?.semesters.find((s) => s.value === semesterValue),
    [grade, semesterValue],
  );

  const unit: UnitNode | undefined = useMemo(
    () => semester?.units.find((u) => u.unitName === unitName),
    [semester, unitName],
  );

  const contents: ContentNode[] = unit?.contents ?? [];

  const handleContentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    onChangeCode(code);
  };

  const buttonBase =
    "rounded-md border border-[#8c8172] bg-[#8c8172] px-3 py-1.5 " +
    "text-xs font-medium text-[#f5f3ea] transition " +
    "hover:bg-[#7c7163] hover:border-[#7c7163]";

  return (
    <>
      {/* 고정 툴바 높이만큼 띄우기 */}
      <div className="h-[70px] print:hidden" />

      {/* 헤더 아래 고정 툴바 */}
      <div className="fixed left-0 right-0 top-[52px] z-40 border-b border-[#8c8172] bg-[#373d46]/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex max-w-5xl items-end justify-between gap-4 px-4 py-2">
          {/* 왼쪽: 드롭다운 3개 */}
          <div className="flex flex-1 items-end gap-3">
            {/* 학년 / 학기 */}
            <div className="flex min-w-[150px] flex-1 flex-col gap-1">
              <span className="text-[11px] font-medium text-[#e5d5b9]">
                학년 / 학기
              </span>
              <select
                className="
                  w-full rounded-md border border-[#515763]
                  bg-[#20252f]
                  px-3 py-1.5 text-sm
                  text-[#f5f3ea]
                  outline-none transition 
                  hover:border-[#f4c46d]
                  focus:border-[#f4c46d]
                  focus:bg-[#20252f]
                  focus:ring-2 focus:ring-[#f4c46d]/40
                "
                value={`${gradeValue}-${semesterValue}`}
                onChange={(e) => {
                  const [g, s] = e.target.value.split("-");
                  setGradeValue(g);
                  setSemesterValue(s);

                  const newGrade = UNIT_TREE.find((gg) => gg.value === g);
                  const newSemester = newGrade?.semesters.find(
                    (ss) => ss.value === s,
                  );
                  const firstUnit = newSemester?.units[0];
                  const firstContent = firstUnit?.contents[0];

                  setUnitName(firstUnit?.unitName ?? unitName);

                  if (firstContent?.code) {
                    onChangeCode(firstContent.code);
                  }
                }}
              >
                {UNIT_TREE.flatMap((g) =>
                  g.semesters.map((s) => (
                    <option
                      key={`${g.value}-${s.value}`}
                      value={`${g.value}-${s.value}`}
                    >
                      {g.label} {s.label}
                    </option>
                  )),
                )}
              </select>
            </div>

            {/* 단원 */}
            <div className="flex min-w-[150px] flex-1 flex-col gap-1">
              <span className="text-[11px] font-medium text-[#e5d5b9]">
                단원
              </span>
              <select
                className="
                  w-full rounded-md border border-[#515763]
                  bg-[#20252f]
                  px-3 py-1.5 text-sm
                  text-[#f5f3ea]
                  outline-none transition 
                  hover:border-[#f4c46d]
                  focus:border-[#f4c46d]
                  focus:bg-[#20252f]
                  focus:ring-2 focus:ring-[#f4c46d]/40
                "
                value={unitName}
                onChange={(e) => {
                  const newUnitName = e.target.value;
                  setUnitName(newUnitName);
                  const newUnit = semester?.units.find(
                    (u) => u.unitName === newUnitName,
                  );
                  const firstContent = newUnit?.contents[0];
                  if (firstContent?.code) {
                    onChangeCode(firstContent.code);
                  }
                }}
              >
                {(semester?.units ?? []).map((u) => (
                  <option key={u.unitName} value={u.unitName}>
                    {u.unitName}
                  </option>
                ))}
              </select>
            </div>

            {/* 내용 */}
            <div className="flex min-w-[150px] flex-1 flex-col gap-1">
              <span className="text-[11px] font-medium text-[#e5d5b9]">
                내용
              </span>
              <select
                className="
                  w-full rounded-md border border-[#515763]
                  bg-[#20252f]
                  px-3 py-1.5 text-sm
                  text-[#f5f3ea]
                  outline-none transition 
                  hover:border-[#f4c46d]
                  focus:border-[#f4c46d]
                  focus:bg-[#20252f]
                  focus:ring-2 focus:ring-[#f4c46d]/40
                "
                value={selectedCode}
                onChange={handleContentChange}
              >
                {contents.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 오른쪽: 버튼들 */}
          {(onPrint || onToggleAnswers || onAnother) && (
            <div className="flex shrink-0 items-center gap-2">

              {onPrint && (
                <button type="button" onClick={onPrint} className={buttonBase}>
                  출력하기
                </button>
              )}
              {onToggleAnswers && (
                <button
                  type="button"
                  onClick={onToggleAnswers}
                  className={buttonBase}
                >
                  {showAnswers ? "문제만 보기" : "정답지 보기"}
                </button>
              )}
              {onAnother && (
                <button
                  type="button"
                  onClick={onAnother}
                  className={buttonBase}
                >
                  다른 문제지
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
