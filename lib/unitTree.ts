// lib/unitTree.ts
export type ContentNode = {
  code: string;       // 페이지 코드 (예: "11103")
  name: string;       // 내용 이름 (예: "소인수분해")
};

export type UnitNode = {
  unitName: string;   // 단원 이름 (예: "소인수분해", "정수와 유리수")
  contents: ContentNode[];
};

export type SemesterNode = {
  label: string;      // "1학기"
  value: string;      // "1"
  units: UnitNode[];
};

export type GradeNode = {
  label: string;      // "1학년"
  value: string;      // "1"
  semesters: SemesterNode[];
};

// 🔽 단원구조.csv 그대로 반영
export const UNIT_TREE: GradeNode[] = [
  {
    label: "1학년",
    value: "1",
    semesters: [
      {
        label: "1학기",
        value: "1",
        units: [
          {
            unitName: "1. 소인수분해",
            contents: [
              { code: "11101", name: "01 소수와 합성수" },
              { code: "11102", name: "02 거듭제곱" },
              { code: "11103", name: "03 소인수" },
              { code: "11104", name: "04 소인수분해" },
              { code: "11105", name: "05 최대공약수" },
              { code: "11106", name: "06 최소공배수" },
            ],
          },
          {
            unitName: "2. 정수와 유리수",
            contents: [
              { code: "11201", name: "절댓값" },
              { code: "11202", name: "수의 크기비교" },
              { code: "11203", name: "정수의 덧셈" },
              { code: "11204", name: "정수와 유리수의 덧셈" },
              { code: "11205", name: "덧셈의 계산법칙" },
              { code: "11206", name: "정수의 뺄셈" },
              { code: "11207", name: "정수와 유리수의 뺄셈" },
              { code: "11208", name: "정수의 덧셈과 뺄셈" },
              { code: "11209", name: "정수와 유리수의 덧셈과 뺄셈1" },
              { code: "11210", name: "정수와 유리수의 덧셈과 뺄셈2" },
              { code: "11211", name: "정수의 곱셈" },
              { code: "11212", name: "정수와 유리수의 곱셈" },
              { code: "11213", name: "분배법칙" },
              { code: "11214", name: "정수의 나눗셈" },
              { code: "11215", name: "정수와 유리수의 나눗셈" },
              { code: "11216", name: "정수의 곱셈과 나눗셈" },
              { code: "11217", name: "정수와 유리수의 곱셈과 나눗셈" },
            ],
          },
        ],
      },
    ],
  },
  {
    label: "3학년",
    value: "2",
    semesters: [
      {
        label: "1학기",
        value: "1",
        units: [
          {
            unitName: "1. 실수와 그 계산",
            contents: [
              { code: "31101", name: "01 제곱근" },
              { code: "31102", name: "02 제곱근의 성질" },
              { code: "31103", name: "03 제곱근의 곱셈" },
              { code: "31104", name: "04 제곱근의 곱셈 2" },
              { code: "31105", name: "05 제곱근의 나눗셈" },
              { code: "31106", name: "06 최소공배수" },
            ],
          },
          {
            unitName: "2. 정수와 유리수",
            contents: [
              { code: "11201", name: "절댓값" },
              { code: "11202", name: "수의 크기비교" },
              { code: "11203", name: "정수의 덧셈" },
              { code: "11204", name: "정수와 유리수의 덧셈" },
              { code: "11205", name: "덧셈의 계산법칙" },
              { code: "11206", name: "정수의 뺄셈" },
              { code: "11207", name: "정수와 유리수의 뺄셈" },
              { code: "11208", name: "정수의 덧셈과 뺄셈" },
              { code: "11209", name: "정수와 유리수의 덧셈과 뺄셈1" },
              { code: "11210", name: "정수와 유리수의 덧셈과 뺄셈2" },
              { code: "11211", name: "정수의 곱셈" },
              { code: "11212", name: "정수와 유리수의 곱셈" },
              { code: "11213", name: "분배법칙" },
              { code: "11214", name: "정수의 나눗셈" },
              { code: "11215", name: "정수와 유리수의 나눗셈" },
              { code: "11216", name: "정수의 곱셈과 나눗셈" },
              { code: "11217", name: "정수와 유리수의 곱셈과 나눗셈" },
            ],
          },
        ],
      },
    ],
  },
];
