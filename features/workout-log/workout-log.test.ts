import { describe, expect, it } from "vitest";

import {
  addSet,
  latestBodyKg,
  withOwnWeight,
  compareSet,
  totalVolumeKg,
  datesWithRecords,
  dayVolumeKg,
  insertWarmupSet,
  setLabels,
  appendDropSet,
  groupDrops,
  recordedSets,
  withoutBlankSets,
  workingSets,
  previousSession,
  matchPreviousSets,
  bestSession,
  removeSet,
  removeWorkout,
  saveSets,
  setSetValue,
  partsByWorkoutCount,
  workoutsOn,
  type Workout,
} from "./index";

const target = {
  date: "2026-10-29",
  part: "등",
  exercise: "렛풀다운",
  brand: "Hammer Strength",
  model: "Select Lat Pulldown",
};

function workout(
  id: string,
  date: string,
  brand: string,
  sets: [number | null, number | null][],
  model = "Select Lat Pulldown"
): Workout {
  return {
    id,
    date,
    part: "등",
    exercise: "렛풀다운",
    brand,
    model,
    sets: sets.map(([weightKg, reps]) => ({ weightKg, reps })),
  };
}

describe("세트 입력", () => {
  it("기록이 없는 날짜에 값을 입력하면 그 운동 기록이 새로 생긴다", () => {
    const log = setSetValue([], target, 0, { weightKg: 52.5, reps: 8 });

    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      date: "2026-10-29",
      exercise: "렛풀다운",
      brand: "Hammer Strength",
      sets: [{ weightKg: 52.5, reps: 8 }],
    });
  });

  it("이미 있는 세트의 값은 고치고 다른 세트는 그대로 둔다", () => {
    let log = setSetValue([], target, 0, { weightKg: 50, reps: 10 });
    log = addSet(log, target);
    log = setSetValue(log, target, 1, { weightKg: 50, reps: 9 });

    expect(log[0].sets).toEqual([
      { weightKg: 50, reps: 10 },
      { weightKg: 50, reps: 9 },
    ]);
  });

  it("세트 추가는 이전 세트 값을 채우지 않은 빈 줄을 만든다", () => {
    let log = setSetValue([], target, 0, { weightKg: 52.5, reps: 8 });
    log = addSet(log, target);

    expect(log[0].sets[1]).toEqual({ weightKg: null, reps: null });
  });
});

describe("저장", () => {
  it("입력한 세트로 통째로 바꿔 저장하고, 빈 줄은 버린다", () => {
    const log = saveSets([], target, [
      { weightKg: 50, reps: 10 },
      { weightKg: null, reps: null },
      { weightKg: 52.5, reps: null },
    ]);

    expect(log[0].sets).toEqual([
      { weightKg: 50, reps: 10 },
      { weightKg: 52.5, reps: null },
    ]);
  });

  it("남는 줄이 없으면 운동을 지우고, 비어 있던 기록은 만들지 않는다", () => {
    const log = [workout("a", "2026-10-29", "Hammer Strength", [[50, 10]])];

    expect(saveSets(log, target, [{ weightKg: null, reps: null }])).toEqual([]);
    expect(saveSets([], target, [{ weightKg: null, reps: null }])).toEqual([]);
  });
});

describe("삭제", () => {
  const log = [workout("a", "2026-10-29", "Hammer Strength", [[52.5, 8], [50, 10], [50, 9]])];

  it("세트를 지우면 뒤 세트의 번호가 당겨진다", () => {
    const next = removeSet(log, target, 0);

    expect(next[0].sets).toEqual([
      { weightKg: 50, reps: 10 },
      { weightKg: 50, reps: 9 },
    ]);
  });

  it("마지막 세트를 지우면 그 운동 기록이 사라진다", () => {
    let next = log;
    for (let i = 0; i < 3; i++) next = removeSet(next, target, 0);

    expect(next).toEqual([]);
  });

  it("운동 기록 하나를 통째로 지운다", () => {
    expect(removeWorkout(log, "a")).toEqual([]);
  });
});

describe("조회와 비교", () => {
  const log = [
    workout("a", "2026-10-22", "Hammer Strength", [[50, 8], [47.5, 10]]),
    workout("b", "2026-10-26", "Hammer Strength", [[50, 10], [50, 9]]),
    workout("c", "2026-10-28", "Life Fitness", [[45, 10]]),
    workout("d", "2026-10-29", "Hammer Strength", [[null, null]]),
  ];

  it("같은 종목이라도 다른 브랜드는 이전 기록으로 치지 않는다", () => {
    const prev = previousSession(log, { exercise: "렛풀다운", brand: "Hammer Strength", model: "Select Lat Pulldown" }, "2026-10-29");

    expect(prev?.id).toBe("b");
  });

  it("고른 날짜보다 앞선 기록만 이전 기록이 된다", () => {
    const prev = previousSession(log, { exercise: "렛풀다운", brand: "Hammer Strength", model: "Select Lat Pulldown" }, "2026-10-26");

    expect(prev?.id).toBe("a");
    expect(
      previousSession(log, { exercise: "렛풀다운", brand: "Hammer Strength", model: "Select Lat Pulldown" }, "2026-10-22")
    ).toBeUndefined();
  });

  it("세트 비교는 무게 × 횟수의 차이를 돌려준다", () => {
    // 52.5 × 8 = 420, 50 × 10 = 500
    expect(compareSet({ weightKg: 52.5, reps: 8 }, { weightKg: 50, reps: 10 })).toEqual({ volumeDiffKg: -80 });
    expect(compareSet({ weightKg: 50, reps: 12 }, { weightKg: 50, reps: 10 })).toEqual({ volumeDiffKg: 100 });
    expect(compareSet({ weightKg: 50, reps: 8 }, undefined)).toBeNull();
  });

  it("값이 없는 운동은 날짜별 목록과 달력 표시에서 빠진다", () => {
    expect(workoutsOn(log, "2026-10-29")).toEqual([]);
    expect(workoutsOn(log, "2026-10-26").map((w) => w.id)).toEqual(["b"]);
    expect([...datesWithRecords(log)].sort()).toEqual(["2026-10-22", "2026-10-26", "2026-10-28"]);
  });
});

describe("날짜의 부위 순서", () => {
  it("운동 수가 많은 부위가 먼저 오고, 같으면 정해진 순서를 따른다", () => {
    const add = (log: Workout[], part: string, exercise: string) =>
      setSetValue(log, { ...target, part, exercise }, 0, { weightKg: 20, reps: 10 });
    let log = add([], "등", "렛풀다운");
    log = add(log, "복근", "크런치");
    log = add(log, "어깨", "숄더 프레스");
    log = add(log, "어깨", "레터럴 레이즈");

    expect(partsByWorkoutCount(log, target.date, ["가슴", "등", "어깨", "복근"])).toEqual([
      { part: "어깨", count: 2 },
      { part: "등", count: 1 },
      { part: "복근", count: 1 },
    ]);
    expect(partsByWorkoutCount(log, "2026-10-30", ["가슴", "등"])).toEqual([]);
  });
});

describe("머신 모델", () => {
  const other = { ...target, model: "Other Pulldown" };

  it("같은 날 같은 브랜드라도 모델이 다르면 별도 기록이 된다", () => {
    let log = setSetValue([], target, 0, { weightKg: 50, reps: 10 });
    log = setSetValue(log, other, 0, { weightKg: 40, reps: 12 });

    expect(log).toHaveLength(2);
    expect(log.map((w) => w.model).sort()).toEqual(["Other Pulldown", "Select Lat Pulldown"]);
  });

  it("지난 기록은 같은 모델에서만 찾는다", () => {
    const log = [
      workout("a", "2026-10-22", "Hammer Strength", [[50, 10]]),
      workout("b", "2026-10-25", "Hammer Strength", [[30, 12]], "Other Pulldown"),
    ];

    const key = { exercise: "렛풀다운", brand: "Hammer Strength" };
    expect(previousSession(log, { ...key, model: "Select Lat Pulldown" }, "2026-10-29")?.id).toBe("a");
    expect(previousSession(log, { ...key, model: "Other Pulldown" }, "2026-10-29")?.id).toBe("b");
    expect(previousSession(log, { ...key, model: "" }, "2026-10-29")).toBeUndefined();
  });
});

describe("총 운동량", () => {
  it("모든 세트의 무게 × 횟수를 더하고, 값이 덜 채워진 세트는 빼고 센다", () => {
    expect(
      totalVolumeKg([
        { weightKg: 50, reps: 10 },
        { weightKg: 52.5, reps: 8 },
        { weightKg: 60, reps: null },
      ]),
    ).toBe(920);
    expect(totalVolumeKg([])).toBe(0);
  });
});

describe("워밍업 세트", () => {
  const warmup = { weightKg: 20, reps: 15, warmup: true };
  const working = { weightKg: 50, reps: 10 };

  it("마지막 워밍업 뒤, 1세트 앞에 빈 줄로 들어간다", () => {
    expect(insertWarmupSet([warmup, working])).toEqual([warmup, { weightKg: null, reps: null, warmup: true }, working]);
  });

  it("세트 번호는 본 세트만 1부터 센다", () => {
    expect(setLabels([warmup, working, working])).toEqual(["Warm-up", "1세트", "2세트"]);
  });

  it("본 세트에서는 빠지고 총 운동량에는 들어간다", () => {
    const log = saveSets([], target, [warmup, working]);

    expect(workingSets(log[0])).toEqual([working]);
    expect(totalVolumeKg(log[0].sets)).toBe(800);
  });
});

describe("드랍세트", () => {
  const set = (weightKg: number, reps: number) => ({ weightKg, reps });
  const drop = (weightKg: number, reps: number) => ({ weightKg, reps, drop: true });
  const sets = [set(10, 15), set(10, 12), drop(7.5, 8), drop(5, 8), set(10, 10)];

  it("마지막 세트에 빈 드랍 줄을 붙이고, 이어 갈 본 세트가 없으면 본 세트를 붙인다", () => {
    expect(appendDropSet([set(10, 12)])).toEqual([set(10, 12), { weightKg: null, reps: null, drop: true }]);
    expect(appendDropSet([{ ...set(5, 10), warmup: true }]).at(-1)).toEqual({ weightKg: null, reps: null });
  });

  it("세트 번호를 늘리지 않고 앞 세트와 묶이며, 세트 수에서는 빠지고 총 운동량에는 들어간다", () => {
    const log = saveSets([], target, sets);

    expect(setLabels(sets)).toEqual(["1세트", "2세트", "드랍 1", "드랍 2", "3세트"]);
    expect(groupDrops(sets)).toEqual([[0], [1, 2, 3], [4]]);
    expect(workingSets(log[0])).toHaveLength(3);
    expect(totalVolumeKg(log[0].sets)).toBe(470);
  });

  it("지난번 같은 세트의 같은 순서 드랍과 짝짓고, 다음 세트 번호는 밀리지 않는다", () => {
    const [previous] = saveSets([], target, [set(9, 15), drop(6, 6), set(9, 12), drop(7, 8), set(9, 10)]);

    expect(matchPreviousSets(sets, previous)).toEqual([set(9, 15), set(9, 12), drop(7, 8), undefined, set(9, 10)]);
  });

  it("시작 세트를 지우면 첫 드랍이 그 자리를 이어받는다", () => {
    const log = removeSet(saveSets([], target, sets), target, 1);

    expect(log[0].sets).toEqual([set(10, 15), set(7.5, 8), drop(5, 8), set(10, 10)]);
    expect(withoutBlankSets([set(10, 15), { weightKg: null, reps: null }, drop(5, 8)])).toEqual([set(10, 15), set(5, 8)]);
    expect(recordedSets({ ...log[0], sets: [{ weightKg: 10, reps: null }, drop(5, 8)] })).toEqual([set(5, 8)]);
  });
});

describe("하루 총 운동량", () => {
  it("그날 모든 운동의 세트를 워밍업까지 더하고 다른 날은 뺀다", () => {
    const first = saveSets([], target, [{ weightKg: 20, reps: 15, warmup: true }, { weightKg: 50, reps: 10 }]);
    const second = saveSets(first, { ...target, brand: "Cybex" }, [{ weightKg: 40, reps: 5 }]);
    const log = saveSets(second, { ...target, date: "2026-10-26" }, [{ weightKg: 100, reps: 1 }]);

    expect(dayVolumeKg(log, target.date)).toBe(1000);
    expect(dayVolumeKg(log, "2026-10-01")).toBe(0);
  });
});

it("머신 기본 무게를 총 운동량과 세트 비교에 더한다", () => {
  const sets = [
    { weightKg: 40, reps: 10 },
    { weightKg: 40, reps: 10, warmup: true },
  ];
  expect(totalVolumeKg(sets, 10)).toBe(1000);
  expect(compareSet({ weightKg: 40, reps: 10 }, { weightKg: 40, reps: 8 }, 10)).toEqual({ volumeDiffKg: 100 });
});

describe("matchPreviousSets", () => {
  it("본 세트는 번호끼리, 워밍업은 순서끼리 짝짓는다", () => {
    const previous = {
      id: "a", date: "2026-12-09", part: "하체", exercise: "스쿼트", brand: "Barbell", model: "",
      sets: [{ weightKg: 10, reps: 10, warmup: true }, { weightKg: 40, reps: 8 }],
    };
    const sets = [{ weightKg: 20, reps: 10, warmup: true }, { weightKg: 45, reps: 8 }, { weightKg: 50, reps: 5 }];
    expect(matchPreviousSets(sets, previous)).toEqual([previous.sets[0], previous.sets[1], undefined]);
  });
});

describe("bestSession", () => {
  it("앞선 날 중 총 운동량이 가장 큰 기록을 고른다", () => {
    const session = (date: string, reps: number) => ({
      id: date, date, part: "하체", exercise: "스쿼트", brand: "Barbell", model: "",
      sets: [{ weightKg: 100, reps }],
    });
    const log = [session("2026-12-01", 10), session("2026-12-05", 5), session("2026-12-09", 20)];
    expect(bestSession(log, log[0], "2026-12-09")?.date).toBe("2026-12-01");
    expect(bestSession(log, log[0], "2026-12-01")).toBeUndefined();
  });
});

describe("어시스티드 운동량", () => {
  it("몸무게에서 보조 무게를 빼서 계산한다", () => {
    expect(totalVolumeKg([{ weightKg: 30, reps: 10, bodyKg: 75 }])).toBe(450);
  });

  it("세트를 더하면 몸무게를 이어받는다", () => {
    const key = { ...target, exercise: "어시스티드 풀업/딥" };
    const log = addSet(saveSets([], key, [{ weightKg: 30, reps: 10, bodyKg: 75 }]), key);
    expect(log[0].sets[1]).toEqual({ weightKg: null, reps: null, bodyKg: 75 });
  });
});

describe("몸무게를 세트 무게로 쓰는 운동", () => {
  it("횟수를 적은 세트에만 몸무게가 들어간다", () => {
    const sets = withOwnWeight([{ weightKg: null, reps: 12 }, { weightKg: null, reps: 10 }, { weightKg: 62, reps: null }], 62);
    expect(sets.map((set) => set.weightKg)).toEqual([62, 62, null]);
    expect(totalVolumeKg(sets)).toBe(62 * 22);
  });

  it("가장 최근에 적은 몸무게를 운동 종류와 상관없이 찾는다", () => {
    const assisted = { ...target, date: "2026-12-01", exercise: "어시스티드 풀업/딥" };
    const own = { ...target, date: "2026-12-05", exercise: "행잉 레그 레이즈" };
    const log = saveSets(saveSets([], assisted, [{ weightKg: 30, reps: 10, bodyKg: 62 }]), own, [{ weightKg: 63, reps: 12 }]);
    const uses = (exercise: string) => exercise === own.exercise;
    expect(latestBodyKg(log, "2026-12-04", uses)).toBe(62);
    expect(latestBodyKg(log, "2026-12-09", uses)).toBe(63);
  });
});
