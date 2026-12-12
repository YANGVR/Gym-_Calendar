import { afterEach, describe, expect, it } from "vitest";

import { clearAllDrafts, clearDraft, getDraft, setDraft } from "./drafts";

const key = { date: "2026-12-12", exercise: "렛풀다운", brand: "Life Fitness", model: "Axiom Series Lat Pulldown" };

describe("입력 중인 세트 임시 보관", () => {
  afterEach(clearAllDrafts);

  it("같은 날짜·운동·머신이면 보관한 세트를 돌려준다", () => {
    setDraft(key, [{ weightKg: 40, reps: 10 }]);

    expect(getDraft({ ...key })).toEqual([{ weightKg: 40, reps: 10 }]);
  });

  it("날짜나 머신이 다르면 섞이지 않는다", () => {
    setDraft(key, [{ weightKg: 40, reps: 10 }]);

    expect(getDraft({ ...key, date: "2026-12-11" })).toBeUndefined();
    expect(getDraft({ ...key, model: "Insignia Series Pulldown" })).toBeUndefined();
  });

  it("지우면 사라진다", () => {
    setDraft(key, [{ weightKg: 40, reps: 10 }]);
    clearDraft(key);

    expect(getDraft(key)).toBeUndefined();
  });
});
