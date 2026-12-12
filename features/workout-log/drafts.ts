import type { WorkoutKey, WorkoutSet } from "./model";

/**
 * 저장 버튼을 누르기 전에 입력하던 세트. 다른 화면(달력, 차트 등)에 갔다 와도 이어 쓰도록 메모리에만 둔다.
 * 새로고침하면 사라지고, 저장하거나 계정이 바뀌면 비운다.
 */
const drafts = new Map<string, WorkoutSet[]>();

const keyOf = ({ date, exercise, brand, model }: WorkoutKey) => `${date}|${exercise}|${brand}|${model}`;

export function getDraft(key: WorkoutKey): WorkoutSet[] | undefined {
  return drafts.get(keyOf(key));
}

export function setDraft(key: WorkoutKey, sets: WorkoutSet[]) {
  drafts.set(keyOf(key), sets);
}

export function clearDraft(key: WorkoutKey) {
  drafts.delete(keyOf(key));
}

export function clearAllDrafts() {
  drafts.clear();
}
