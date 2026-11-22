import { createPersistedStore } from "@/lib/persisted-store";

import type { WeightUnit } from "./index";

function isUnit(value: unknown): value is WeightUnit {
  return value === "kg" || value === "lb";
}

function isUnitMap(value: unknown): value is Record<string, WeightUnit> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && Object.values(value).every(isUnit);
}

/** 운동(종목·브랜드·모델)별로 고른 단위. 고른 적 없는 운동은 예전 전체 설정(없으면 kg)을 따른다. */
const perMachine = createPersistedStore<Record<string, WeightUnit>>("gym-unit:v2", {}, isUnitMap);
const legacy = createPersistedStore<WeightUnit>("gym-unit:v1", "kg", isUnit);

type MachineKey = { exercise: string; brand: string; model: string };

const unitKey = (key: MachineKey) => `${key.exercise}|${key.brand}|${key.model}`;

/** 운동마다 단위를 따로 돌려주는 함수. 여러 운동을 한 화면에 보여 줄 때 쓴다. */
export function useUnitOf(): (key: MachineKey) => WeightUnit {
  const [map] = perMachine.useStore();
  const [fallback] = legacy.useStore();
  return (key) => map[unitKey(key)] ?? fallback;
}

/** [이 운동의 단위, 이 운동의 단위 바꾸기]. 선택은 이 브라우저에 저장되고 다른 운동에는 영향이 없다. */
export function useWeightUnit(key: MachineKey): [WeightUnit, (unit: WeightUnit) => void] {
  const unitOf = useUnitOf();
  const [, update] = perMachine.useStore();
  return [unitOf(key), (next) => update((current) => ({ ...current, [unitKey(key)]: next }))];
}
