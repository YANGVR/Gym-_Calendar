/**
 * 한 운동일(세로줄)의 점들을 번호가 보이도록 위아래로 벌린다.
 * 서로 step보다 가까운 점은 한 묶음으로 만들어, 묶음의 가운데는 원래 값에 두고 step 간격으로 쌓는다.
 * 같은 높이면 번호가 큰 세트(입력에서 뒤쪽)가 위로 간다. 묶음은 min–max 범위를 벗어나지 않는다.
 * 입력과 같은 순서로 새 세로 위치(작을수록 위)를 돌려준다.
 */
export function stackDots(ys: number[], step: number, min: number, max: number): number[] {
  type Stack = { members: number[]; top: number };
  const topOf = (members: number[]) => {
    const middle = members.reduce((sum, i) => sum + ys[i], 0) / members.length;
    const height = (members.length - 1) * step;
    return Math.max(min, Math.min(middle - height / 2, max - height));
  };
  const stacks: Stack[] = [];
  const order = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b] || b - a);
  for (const index of order) {
    let current: Stack = { members: [index], top: topOf([index]) };
    // 벌리고 나면 위 묶음과 다시 가까워질 수 있어서, 떨어질 때까지 합친다.
    while (stacks.length > 0) {
      const above = stacks[stacks.length - 1];
      if (current.top - (above.top + (above.members.length - 1) * step) >= step) break;
      stacks.pop();
      const members = [...above.members, ...current.members];
      current = { members, top: topOf(members) };
    }
    stacks.push(current);
  }
  const result = new Array<number>(ys.length);
  for (const stack of stacks) stack.members.forEach((index, i) => (result[index] = stack.top + i * step));
  return result;
}
