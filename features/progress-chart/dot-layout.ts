/**
 * 한 운동일(세로줄)의 점들이 겹치지 않도록 좌우로 비켜 놓는 거리를 정한다.
 * 세로 위치가 diameter보다 가까운 점은 가운데, 오른쪽, 왼쪽 순서로 빈 자리를 찾는다.
 * 입력과 같은 순서로 가로 이동 거리를 돌려준다.
 */
export function dotOffsets(ys: number[], diameter: number): number[] {
  const placed: { x: number; y: number }[] = [];
  return ys.map((y) => {
    for (let step = 0; ; step += 1) {
      // 0, +1, -1, +2, -2 …
      const x = (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * diameter || 0;
      if (placed.every((dot) => Math.hypot(dot.x - x, dot.y - y) >= diameter)) {
        placed.push({ x, y });
        return x;
      }
    }
  });
}
