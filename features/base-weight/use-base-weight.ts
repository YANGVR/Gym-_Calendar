import { createPersistedStore } from "@/lib/persisted-store";

function isWeightMap(value: unknown): value is Record<string, number> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((weight) => typeof weight === "number" && Number.isFinite(weight) && weight >= 0)
  );
}

const store = createPersistedStore<Record<string, number>>("gym-base-weight:v1", {}, isWeightMap);

type MachineKey = { exercise: string; brand: string; model: string };

const baseKey = (key: MachineKey) => `${key.exercise}|${key.brand}|${key.model}`;

/**
 * [이 머신의 기본 무게(kg, 없으면 null), 기본 무게 바꾸기].
 * 플레이트 머신은 원판을 끼우지 않아도 팔 자체의 무게가 있다. 머신마다 따로 이 브라우저에 저장하고, null이나 0을 넣으면 지운다.
 */
export function useBaseWeight(key: MachineKey): [number | null, (kg: number | null) => void] {
  const [map, update] = store.useStore();
  const current = map[baseKey(key)] ?? null;
  return [
    current,
    (kg) =>
      update((previous) => {
        const next = { ...previous };
        if (kg === null || kg <= 0) delete next[baseKey(key)];
        else next[baseKey(key)] = kg;
        return next;
      }),
  ];
}
