import { useBaseWeights } from "@/features/base-weight";
import { isEquipment, machineExerciseOf, officialBaseKg } from "@/features/catalog";

type Machine = { exercise: string; brand: string; model: string };

/**
 * 머신의 기본 무게. 사용자가 적은 값이 먼저고, 없으면 공개 자료의 값이다.
 * 기록, 달력, 차트가 같은 값으로 운동량을 계산하도록 여기서 한 번만 정한다.
 */
export function useMachineBase() {
  const [entered, setEntered] = useBaseWeights();
  // 스미스 동작은 모두 같은 머신이라 기본 무게를 함께 쓴다.
  const keyOf = (machine: Machine) => ({ ...machine, exercise: machineExerciseOf(machine.exercise) });
  const official = (machine: Machine) =>
    isEquipment(machine.brand) ? null : officialBaseKg(machine.brand, machine.model);
  return {
    baseOf: (machine: Machine) => entered(keyOf(machine)) ?? official(machine),
    isEntered: (machine: Machine) => entered(keyOf(machine)) !== null,
    setBase: (machine: Machine, kg: number | null) => setEntered(keyOf(machine), kg),
  };
}
