import { describe, expect, it } from "vitest";

import { stackDots } from "./stack";

describe("점 세로로 쌓기", () => {
  it("떨어진 점은 원래 위치에 둔다", () => {
    expect(stackDots([20, 80, 150], 10, 0, 200)).toEqual([20, 80, 150]);
  });

  it("겹치는 점은 원래 값의 가운데를 중심으로 벌리고, 같은 높이면 큰 번호가 위로 간다", () => {
    // 2세트와 4세트는 100, 6세트는 97
    expect(stackDots([100, 100, 97], 10, 0, 200)).toEqual([109, 99, 89]);
  });

  it("벌린 점끼리는 간격보다 가깝지 않고 범위를 넘지 않는다", () => {
    const placed = stackDots([200, 198, 196, 184, 3, 0], 10, 0, 200).sort((a, b) => a - b);

    expect(placed[0]).toBeGreaterThanOrEqual(0);
    expect(placed.at(-1)).toBeLessThanOrEqual(200);
    for (let i = 1; i < placed.length; i += 1) expect(placed[i] - placed[i - 1]).toBeGreaterThanOrEqual(10 - 1e-9);
  });
});
