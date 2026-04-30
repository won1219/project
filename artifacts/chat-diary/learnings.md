# Chat Diary — Learnings

---
category: task-ordering
applied: not-yet
---
## T13(DiaryDetail)을 T9 직후로 앞당김

**상황**: Step 2 Task 순서 결정. plan-reviewer 후속 UX 리뷰가 "save→view loop을 일찍 닫아야 가치 누적이 빠르다"고 지적했음. plan.md에는 T13이 T12 뒤에 배치돼 있었지만 의존성은 T1, T5만 있음.
**판단**: T9(저장) 직후 T13(조회) 실행 — 저장한 일기를 즉시 달력에서 다시 볼 수 있어야 사용자가 "저장됐다"는 신뢰감을 얻는다. plan의 권장 순서 메모를 따름.
**다시 마주칠 가능성**: 중간 — 다른 feature에서도 "쓰기·읽기" loop을 한 번에 닫지 않으면 같은 어색함이 발생.
