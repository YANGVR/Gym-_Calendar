import { describe, expect, it } from "vitest";

import { dotOffsets } from "./dot-layout";

describe("점 겹침 피하기", () => {
  it("충분히 떨어진 점은 가운데에 둔다", () => {
    expect(dotOffsets([10, 50, 100], 14)).toEqual([0, 0, 0]);
  });

  it("세로로 가까운 점은 오른쪽, 왼쪽 순서로 비켜 놓는다", () => {
    expect(dotOffsets([100, 100, 100], 14)).toEqual([0, 14, -14]);
  });

  it("비켜 놓은 뒤에는 어떤 두 점도 지름보다 가깝지 않다", () => {
    const ys = [100, 104, 108, 112, 130];
    const dots = dotOffsets(ys, 14).map((x, i) => ({ x, y: ys[i] }));

    for (let i = 0; i < dots.length; i += 1) {
      for (let j = i + 1; j < dots.length; j += 1) {
        expect(Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y)).toBeGreaterThanOrEqual(14);
      }
    }
  });
});
