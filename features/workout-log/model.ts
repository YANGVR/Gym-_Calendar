import { loadKg } from "@/lib/load";

export type WorkoutSet = {
  weightKg: number | null;
  reps: number | null;
  /** 1세트 앞에 하는 워밍업 세트. 세트 번호, 세트별 비교, 세트별 차트에서 빠지고 총 운동량에는 들어간다. */
  warmup?: boolean;
  /** 어시스티드 머신에서 그날의 몸무게(kg). 있으면 weightKg는 몸무게에서 빼는 보조 무게다. */
  bodyKg?: number;
};

export type Workout = {
  id: string;
  date: string;
  part: string;
  exercise: string;
  brand: string;
  /** 머신 모델 이름. 모델을 고르지 않는 기록(프리웨이트, 모델이 도입되기 전 기록)은 빈 문자열. */
  model: string;
  sets: WorkoutSet[];
};

/** 날짜 + 종목 + 브랜드 + 모델이 하나의 운동 기록을 가리킨다. */
export type WorkoutKey = { date: string; exercise: string; brand: string; model: string };
/** 같은 머신(종목 + 브랜드 + 모델)의 기록끼리 비교하고 차트에 그린다. */
export type MachineKey = { exercise: string; brand: string; model: string };
export type WorkoutTarget = WorkoutKey & { part: string };

export type RecordedSet = WorkoutSet & { weightKg: number; reps: number };

export function isRecorded(set: WorkoutSet): set is RecordedSet {
  return set.weightKg !== null && set.reps !== null;
}

export function recordedSets(workout: Workout): RecordedSet[] {
  return workout.sets.filter(isRecorded);
}

/** 워밍업을 뺀 본 세트 중 값이 모두 입력된 것. 비교와 차트는 이것만 본다. */
export function workingSets(workout: Workout): RecordedSet[] {
  return recordedSets(workout).filter((set) => !set.warmup);
}

/** 목록 순서대로의 세트 번호. 워밍업은 번호가 없고(null), 본 세트만 1부터 센다. */
export function setNumbers(sets: WorkoutSet[]): (number | null)[] {
  let count = 0;
  return sets.map((set) => (set.warmup ? null : ++count));
}

export function setLabel(number: number | null): string {
  return number === null ? "Warm-up" : `${number}세트`;
}

const BLANK: WorkoutSet = { weightKg: null, reps: null };

/** 새 빈 줄. 같은 운동에 몸무게가 적혀 있으면 이어받는다. */
function blankFor(sets: WorkoutSet[]): WorkoutSet {
  const bodyKg = bodyKgOf(sets);
  return bodyKg === undefined ? { ...BLANK } : { ...BLANK, bodyKg };
}

export function bodyKgOf(sets: WorkoutSet[]): number | undefined {
  return sets.find((set) => set.bodyKg !== undefined)?.bodyKg;
}

/** 모든 줄의 몸무게를 바꾼다. null이면 지운다. */
export function withBodyKg(sets: WorkoutSet[], bodyKg: number | null): WorkoutSet[] {
  return sets.map((set) => {
    const next = { ...set };
    if (bodyKg === null) delete next.bodyKg;
    else next.bodyKg = bodyKg;
    return next;
  });
}

/** 몸무게를 세트 무게로 쓰는 종목에서, 세트에 적힌 몸무게. */
export function ownWeightKgOf(sets: WorkoutSet[]): number | undefined {
  return sets.find((set) => set.weightKg !== null && set.weightKg > 0)?.weightKg ?? undefined;
}

/** 횟수를 적은 모든 줄의 무게를 몸무게로 채운다. 횟수가 없는 줄은 빈 줄로 남긴다. */
export function withOwnWeight(sets: WorkoutSet[], kg: number | undefined): WorkoutSet[] {
  return sets.map((set) => ({ ...set, weightKg: set.reps === null ? null : (kg ?? null) }));
}

/** date까지의 기록 중 가장 최근에 적은 몸무게. usesBodyWeight는 몸무게를 세트 무게로 쓰는 종목인지 알려 준다. */
export function latestBodyKg(
  log: Workout[],
  date: string,
  usesBodyWeight: (exercise: string) => boolean = () => false
): number | undefined {
  const bodyOf = (workout: Workout) =>
    usesBodyWeight(workout.exercise) ? ownWeightKgOf(workout.sets) : bodyKgOf(workout.sets);
  const latest = log
    .filter((workout) => workout.date <= date && bodyOf(workout) !== undefined)
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  return latest && bodyOf(latest);
}

function createId(): string {
  return crypto.randomUUID();
}

function matches(workout: Workout, key: WorkoutKey): boolean {
  return workout.date === key.date && workout.exercise === key.exercise && workout.brand === key.brand && workout.model === key.model;
}

export function findWorkout(log: Workout[], key: WorkoutKey): Workout | undefined {
  return log.find((workout) => matches(workout, key));
}

function upsert(log: Workout[], target: WorkoutTarget, change: (sets: WorkoutSet[]) => WorkoutSet[]): Workout[] {
  const existing = findWorkout(log, target);
  if (!existing) {
    const sets = change([]);
    if (sets.length === 0) return log;
    return [
      ...log,
      {
        id: createId(),
        date: target.date,
        part: target.part,
        exercise: target.exercise,
        brand: target.brand,
        model: target.model,
        sets,
      },
    ];
  }
  const sets = change(existing.sets);
  if (sets.length === 0) return log.filter((workout) => workout !== existing);
  return log.map((workout) => (workout === existing ? { ...workout, sets } : workout));
}

/** index번째 세트의 값을 고친다. 운동 기록이나 세트가 없으면 만든다. */
export function setSetValue(
  log: Workout[],
  target: WorkoutTarget,
  index: number,
  patch: Partial<WorkoutSet>
): Workout[] {
  return upsert(log, target, (sets) => {
    const next = [...sets];
    while (next.length <= index) next.push(blankFor(sets));
    next[index] = { ...next[index], ...patch };
    return next;
  });
}

/** 세트 목록 맨 아래에 빈 줄을 붙인다. 이전 세트 값은 채우지 않는다. */
export function appendSet(sets: WorkoutSet[]): WorkoutSet[] {
  const base = sets.length === 0 ? [{ ...BLANK }] : sets;
  return [...base, blankFor(sets)];
}

/** 빈 워밍업 줄을 마지막 워밍업 바로 뒤, 곧 1세트 앞에 끼워 넣는다. */
export function insertWarmupSet(sets: WorkoutSet[]): WorkoutSet[] {
  const base = sets.length === 0 ? [{ ...BLANK }] : sets;
  const at = base.findLastIndex((set) => set.warmup) + 1;
  return [...base.slice(0, at), { ...blankFor(sets), warmup: true }, ...base.slice(at)];
}

/** 빈 줄을 맨 아래에 붙인다. */
export function addSet(log: Workout[], target: WorkoutTarget): Workout[] {
  return upsert(log, target, appendSet);
}

/** 값이 하나도 없는 빈 줄을 뺀다. */
export function withoutBlankSets(sets: WorkoutSet[]): WorkoutSet[] {
  return sets.filter((set) => set.weightKg !== null || set.reps !== null);
}

/** 운동의 세트를 입력한 목록으로 통째로 바꿔 저장한다. 빈 줄은 버리고, 남는 줄이 없으면 운동을 지운다. */
export function saveSets(log: Workout[], target: WorkoutTarget, sets: WorkoutSet[]): Workout[] {
  return upsert(log, target, () => withoutBlankSets(sets));
}

export function removeSet(log: Workout[], key: WorkoutKey, index: number): Workout[] {
  const existing = findWorkout(log, key);
  if (!existing) return log;
  return upsert(log, { ...key, part: existing.part }, (sets) => sets.filter((_, i) => i !== index));
}

export function removeWorkout(log: Workout[], id: string): Workout[] {
  return log.filter((workout) => workout.id !== id);
}

/**
 * sets의 각 줄에 대응하는 지난 운동일의 세트. 본 세트는 같은 번호끼리, 워밍업은 같은 순서끼리 짝짓는다.
 * 짝이 없으면 undefined.
 */
export function matchPreviousSets(sets: WorkoutSet[], previous: Workout | undefined): (RecordedSet | undefined)[] {
  const working = previous ? workingSets(previous) : [];
  const warmups = previous ? recordedSets(previous).filter((set) => set.warmup) : [];
  let warmupCount = 0;
  return setNumbers(sets).map((number) => (number === null ? warmups[warmupCount++] : working[number - 1]));
}

/** 같은 머신(종목·브랜드·모델)에서 beforeDate보다 앞선 가장 최근 운동일의 기록. */
export function previousSession(
  log: Workout[],
  key: MachineKey,
  beforeDate: string
): Workout | undefined {
  return log
    .filter(
      (workout) =>
        workout.exercise === key.exercise &&
        workout.brand === key.brand &&
        workout.model === key.model &&
        workout.date < beforeDate &&
        workingSets(workout).length > 0
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
}

/** 지난번 같은 번호의 세트와 운동량(무게 × 횟수)의 차이. 비교할 세트가 없으면 null. */
export function compareSet(current: RecordedSet, previous: RecordedSet | undefined, baseKg = 0) {
  if (!previous) return null;
  const diff = loadKg(current, baseKg) * current.reps - loadKg(previous, baseKg) * previous.reps;
  return { volumeDiffKg: Math.round(diff * 100) / 100 };
}

/** 세트의 운동량(실제 무게 × 횟수)을 더한 값. 무게와 횟수가 모두 있는 세트만 세고 워밍업도 넣는다. */
export function totalVolumeKg(sets: WorkoutSet[], baseKg = 0): number {
  const total = sets.filter(isRecorded).reduce((sum, set) => sum + loadKg(set, baseKg) * set.reps, 0);
  return Math.round(total * 100) / 100;
}

/** 그날 한 모든 운동의 총 운동량을 더한 값. */
export function dayVolumeKg(log: Workout[], date: string, baseOf: (workout: Workout) => number | null = () => 0): number {
  const total = workoutsOn(log, date).reduce((sum, workout) => sum + totalVolumeKg(workout.sets, baseOf(workout) ?? 0), 0);
  return Math.round(total * 100) / 100;
}

/** 값이 하나라도 기록된 운동만, 그날의 목록으로 돌려준다. */
export function workoutsOn(log: Workout[], date: string): Workout[] {
  return log.filter((workout) => workout.date === date && recordedSets(workout).length > 0);
}

/** 그날 기록한 부위와 운동 수를, 수가 많은 순서로 돌려준다. 수가 같으면 order에 적힌 순서를 따른다. */
export function partsByWorkoutCount(log: Workout[], date: string, order: readonly string[]): { part: string; count: number }[] {
  const workouts = workoutsOn(log, date);
  return order
    .map((part) => ({ part, count: workouts.filter((workout) => workout.part === part).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
}

export function datesWithRecords(log: Workout[]): Set<string> {
  return new Set(log.filter((workout) => recordedSets(workout).length > 0).map((workout) => workout.date));
}

/** 같은 머신에서 beforeDate보다 앞선 날 중 총 운동량이 가장 컸던 날의 기록. 같으면 더 최근 것. */
export function bestSession(log: Workout[], key: MachineKey, beforeDate: string, baseKg = 0): Workout | undefined {
  let best: Workout | undefined;
  for (const workout of sessionsOf(log, key)) {
    if (workout.date >= beforeDate) break;
    if (!best || totalVolumeKg(workout.sets, baseKg) >= totalVolumeKg(best.sets, baseKg)) best = workout;
  }
  return best;
}

/** 같은 머신(종목·브랜드·모델)의 기록된 운동일들을 오래된 순서로. */
export function sessionsOf(log: Workout[], key: MachineKey): Workout[] {
  return log
    .filter(
      (workout) =>
        workout.exercise === key.exercise &&
        workout.brand === key.brand &&
        workout.model === key.model &&
        workingSets(workout).length > 0
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}
