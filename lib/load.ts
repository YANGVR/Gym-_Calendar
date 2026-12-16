/**
 * 한 번 들 때의 실제 무게(kg). 보통은 머신 기본 무게에 세트 무게를 더한다.
 * 몸무게가 적힌 세트(어시스티드 머신)는 세트 무게가 보조 무게라 몸무게에서 뺀다.
 */
export function loadKg(set: { weightKg: number; bodyKg?: number }, baseKg = 0): number {
  return set.bodyKg === undefined ? baseKg + set.weightKg : Math.max(0, set.bodyKg - set.weightKg);
}
