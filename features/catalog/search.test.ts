import { describe, expect, it } from "vitest";

import { BRANDS, searchExercises } from "./index";

describe("운동 검색", () => {
  it("브랜드를 영어로도 한글로도 찾는다", () => {
    const english = searchExercises("star trac");
    expect(english.length).toBeGreaterThan(0);
    expect(english.every((hit) => hit.brand === "Star Trac")).toBe(true);
    for (const query of ["스타트랙", "스타트렉", "스타 트랙", "STARTRAC", "스타트랙ㄱ"]) {
      expect(searchExercises(query)).toHaveLength(english.length);
    }
  });

  it("모든 브랜드가 자기 이름으로 검색된다", () => {
    for (const brand of BRANDS) expect(searchExercises(brand).some((hit) => hit.brand === brand)).toBe(true);
  });

  it("머신 이름으로 찾고, 고르는 데 필요한 값을 함께 돌려준다", () => {
    expect(searchExercises("neck press 4371")).toEqual([
      expect.objectContaining({
        part: "어깨",
        exercise: "숄더 프레스",
        brand: "Gym80",
        model: "Pure Kraft Neck Press (4371)",
        category: "Plate",
      }),
    ]);
  });

  it("브랜드와 종목, 카테고리를 섞어 쓰면 모두 맞는 것만 남는다", () => {
    const hits = searchExercises("짐80 숄더프레스 plate");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.brand === "Gym80" && h.label.includes("숄더 프레스") && h.category === "Plate")).toBe(true);
  });

  it("흔한 다른 표기를 받아 주고, 이름이 그대로 맞는 것을 앞에 둔다", () => {
    expect(searchExercises("랫풀다운").some((hit) => hit.exercise === "렛풀다운")).toBe(true);
    const rows = searchExercises("로우 로우");
    expect(rows[0].exact).toBe(true);
    expect(rows.findIndex((hit) => !hit.exact)).toBeGreaterThan(rows.findLastIndex((hit) => hit.exact));
  });

  it("프리웨이트도 찾고, 빈 검색어나 없는 이름은 결과가 없다", () => {
    expect(searchExercises("덤벨 숄더 프레스")).toContainEqual(
      expect.objectContaining({ exercise: "숄더 프레스", brand: "Dumbbell", model: "" }),
    );
    expect(searchExercises("  ")).toEqual([]);
    expect(searchExercises("없는머신이름")).toEqual([]);
  });
});
