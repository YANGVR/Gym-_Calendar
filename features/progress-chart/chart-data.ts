import { toDisplayVolume, type WeightUnit } from "@/features/weight-unit";
import { loadKg } from "@/lib/load";

export const CHART_SESSION_COUNT = 5;

/** 차트가 필요로 하는 운동일의 모양. 기록 모듈의 Workout이 그대로 들어맞는다. */
export type ChartSession = {
  date: string;
  /** 머신 기본 무게(kg). 세트 무게에 더해 운동량을 계산한다. */
  baseKg?: number;
  sets: { weightKg: number | null; reps: number | null; warmup?: boolean; drop?: boolean; bodyKg?: number }[];
};
const AXIS_STEP = 100;

export type ChartLine = { setNumber: number; points: (number | null)[] };

export type ChartData = {
  dates: string[];
  lines: ChartLine[];
  yMin: number;
  yMax: number;
  ticks: number[];
};

/** 운동일마다 값이 모두 채워진 세트의 운동량(무게 × 횟수). 워밍업과 드랍은 allSets일 때만 넣는다. */
function sessionVolumes(sessions: ChartSession[], unit: WeightUnit, allSets = false): number[][] {
  return sessions.map((session) =>
    session.sets.flatMap((set) =>
      ((set.warmup || set.drop) && !allSets) || set.weightKg === null || set.reps === null ? [] : [toDisplayVolume(loadKg({ weightKg: set.weightKg, bodyKg: set.bodyKg }, session.baseKg) * set.reps, unit)]
    )
  );
}

/** 값에 맞춘 세로축 범위와 눈금. */
function axisFor(values: number[]) {
  const yMin = values.length ? Math.max(0, Math.floor(Math.min(...values) / AXIS_STEP) * AXIS_STEP - AXIS_STEP) : 0;
  const yMax = values.length ? Math.ceil(Math.max(...values) / AXIS_STEP) * AXIS_STEP + AXIS_STEP : AXIS_STEP;
  const ticks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) / 4) * i);
  return { yMin, yMax, ticks };
}

/**
 * 같은 종목·브랜드의 운동일들(오래된 순)에서 최근 5번을 골라,
 * 세트 번호별 운동량(무게 × 횟수) 선과 세로축 범위를 만든다.
 */
export function buildChartData(sessions: ChartSession[], unit: WeightUnit): ChartData {
  const recent = sessions.slice(-CHART_SESSION_COUNT);
  const volumes = sessionVolumes(recent, unit);
  const setCount = Math.max(0, ...volumes.map((v) => v.length));
  const lines: ChartLine[] = Array.from({ length: setCount }, (_, index) => ({
    setNumber: index + 1,
    points: volumes.map((v) => v[index] ?? null),
  }));

  return { dates: recent.map((session) => session.date), lines, ...axisFor(volumes.flat()) };
}

/** 최근 5번 운동일의 총 운동량(워밍업과 드랍을 포함한 모든 세트의 무게 × 횟수 합) 선 하나. */
export function buildTotalChartData(sessions: ChartSession[], unit: WeightUnit): ChartData {
  const recent = sessions.slice(-CHART_SESSION_COUNT);
  const totals = sessionVolumes(recent, unit, true).map((volumes) => volumes.reduce((sum, volume) => sum + volume, 0));

  return {
    dates: recent.map((session) => session.date),
    lines: [{ setNumber: 1, points: totals }],
    ...axisFor(totals),
  };
}
