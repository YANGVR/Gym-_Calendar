import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { replace, stored } = vi.hoisted(() => ({
  replace: vi.fn(),
  stored: { log: [] as unknown[], params: "", update: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(stored.params),
  useRouter: () => ({ replace, push: vi.fn() }),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));
vi.mock("@/features/workout-log", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/workout-log")>()),
  useWorkoutLog: () => [stored.log, stored.update],
}));

import { equipmentOf, freeWeightExercises } from "@/features/catalog";

import { RecordScreen } from "./record-screen";

const buttonNames = (group: HTMLElement) =>
  within(group)
    .getAllByRole("button")
    .map((b) => b.textContent);
const cardNames = (group: HTMLElement) =>
  within(group)
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label"));

describe("운동 고르기: Machine", () => {
  beforeEach(() => replace.mockClear());

  it("종목과 브랜드 사이에 머신 카테고리를 고르고, 카테고리에 속한 브랜드만 보인다", () => {
    render(<RecordScreen />);

    fireEvent.click(screen.getByRole("button", { name: "등" }));

    const categories = screen.getByRole("group", { name: "머신 카테고리" });
    expect(buttonNames(categories)).toEqual(["Pin", "Plate"]);

    // 처음에는 첫 카테고리(Pin)가 골라져 있고, Plate 모델이 없는 Cybex도 보인다.
    expect(screen.getByRole("button", { name: /Cybex/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Hammer Strength/ })).toBeInTheDocument();

    fireEvent.click(within(categories).getByRole("button", { name: "Plate" }));

    expect(screen.getByRole("button", { name: /Gym80/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Hammer Strength/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cybex/ })).not.toBeInTheDocument();
  });

  it("카테고리가 하나뿐인 종목은 그 하나만 보이고 브랜드가 바로 나온다", () => {
    render(<RecordScreen />);

    fireEvent.click(screen.getByRole("button", { name: "가슴" }));
    fireEvent.click(screen.getByRole("button", { name: "케이블 크로스오버" }));

    expect(
      buttonNames(screen.getByRole("group", { name: "머신 카테고리" })),
    ).toEqual(["Pin"]);
    expect(
      screen.getByRole("button", { name: /Technogym/ }),
    ).toBeInTheDocument();
  });
});

describe("운동 고르기: 머신 모델", () => {
  beforeEach(() => replace.mockClear());

  it("모델이 여러 개인 브랜드를 누르면 모델 카드가 나오고, 모델을 골라야 선택된다", () => {
    render(<RecordScreen />);

    fireEvent.click(screen.getByRole("button", { name: "체스트 프레스" }));
    fireEvent.click(screen.getByRole("button", { name: /Hammer Strength/ }));

    expect(replace).not.toHaveBeenCalled();
    const models = screen.getByRole("group", { name: "머신 모델" });
    expect(buttonNames(models)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("MTS Iso-Lateral Chest Press"),
      ]),
    );

    fireEvent.click(
      within(models).getByRole("button", {
        name: /MTS Iso-Lateral Chest Press/,
      }),
    );

    expect(replace).toHaveBeenCalledTimes(1);
    const url = new URL(replace.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("brand")).toBe("Hammer Strength");
    expect(url.searchParams.get("model")).toBe("MTS Iso-Lateral Chest Press");
  });

  it("모델이 하나뿐인 브랜드도 모델 카드를 눌러 선택하고, 브랜드 카드에는 머신 이미지 없이 로고만 있다", () => {
    render(<RecordScreen />);

    fireEvent.click(screen.getByRole("button", { name: "등" }));
    fireEvent.click(screen.getByRole("button", { name: "시티드 로우" }));
    const technogym = screen.getByRole("button", { name: /Technogym/ });

    expect(
      within(technogym)
        .getAllByRole("img")
        .map((img) => img.getAttribute("alt")),
    ).toEqual(["Technogym 로고"]);
    fireEvent.click(technogym);
    expect(replace).not.toHaveBeenCalled();

    fireEvent.click(
      within(screen.getByRole("group", { name: "머신 모델" })).getByRole(
        "button",
        { name: /Selection 900 Low Row/ },
      ),
    );

    const url = new URL(replace.mock.calls[0][0], "http://localhost");
    expect(url.searchParams.get("model")).toBe("Selection 900 Low Row");
  });
});

describe("운동 고르기: 자주 한 순서", () => {
  const workout = (id: string, brand: string, model: string) => ({
    id,
    date: `2026-01-0${id}`,
    part: "가슴",
    exercise: "체스트 프레스",
    brand,
    model,
    sets: [{ weightKg: 40, reps: 10 }],
  });
  beforeEach(() => {
    stored.log = [
      workout("1", "Cybex", "Eagle NX Chest Press"),
      workout("2", "Hammer Strength", "MTS Iso-Lateral Chest Press"),
      workout("3", "Hammer Strength", "MTS Iso-Lateral Chest Press"),
    ];
    return () => {
      stored.log = [];
    };
  });

  it("기록이 많은 브랜드와 머신 모델이 앞에 온다", () => {
    render(<RecordScreen />);
    fireEvent.click(screen.getByRole("button", { name: "체스트 프레스" }));

    const brands = screen
      .getAllByRole("button", { name: /머신 \d+종/ })
      .map((button) => button.textContent);
    expect(brands[0]).toContain("Hammer Strength");

    fireEvent.click(screen.getByRole("button", { name: /Hammer Strength/ }));
    const models = buttonNames(screen.getByRole("group", { name: "머신 모델" }));
    expect(models[0]).toContain("MTS Iso-Lateral Chest Press");
  });

  it("기록이 많은 종목 버튼이 앞에 오고 처음부터 골라져 있다", () => {
    stored.log = [
      { ...workout("1", "Cybex", "Eagle NX Fly"), exercise: "펙덱 플라이" },
    ];
    render(<RecordScreen />);

    const exercises = screen.getByRole("group", { name: "종목" });
    expect(buttonNames(exercises)[0]).toBe("펙덱 플라이");
    expect(
      within(exercises).getByRole("button", { name: "펙덱 플라이" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("프리웨이트도 기록이 많은 운동이 앞에 온다", () => {
    const equipment = equipmentOf("가슴")[0];
    const last = freeWeightExercises("가슴", equipment).at(-1)!;
    stored.log = [{ ...workout("1", equipment, ""), exercise: last }];

    render(<RecordScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Free Weight" }));

    expect(
      cardNames(screen.getByRole("group", { name: "프리웨이트 종목" }))[0],
    ).toBe(last);
  });
});

describe("운동 고르기: Free Weight", () => {
  beforeEach(() => replace.mockClear());

  function openFreeWeight() {
    render(<RecordScreen />);
    fireEvent.click(
      within(screen.getByRole("group", { name: "분류" })).getByRole("button", {
        name: "Free Weight",
      }),
    );
  }

  it("분류는 Machine과 Free Weight이고, Free Weight에는 머신 카테고리와 브랜드가 없다", () => {
    render(<RecordScreen />);

    const kinds = screen.getByRole("group", { name: "분류" });
    expect(buttonNames(kinds)).toEqual(["Machine", "Free Weight"]);

    fireEvent.click(within(kinds).getByRole("button", { name: "Free Weight" }));

    expect(
      screen.queryByRole("group", { name: "머신 카테고리" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("머신 브랜드")).not.toBeInTheDocument();
    // 부위는 머신과 같다.
    expect(buttonNames(screen.getByRole("group", { name: "부위" }))).toEqual([
      "가슴",
      "등",
      "어깨",
      "하체",
      "팔",
      "복근",
    ]);
  });

  it("부위를 고르고 Dumbbell과 Barbell로 나뉜 대표 운동 목록을 본다", () => {
    openFreeWeight();

    expect(buttonNames(screen.getByRole("group", { name: "장비" }))).toEqual([
      "Dumbbell",
      "Barbell",
      "Cable",
      "Bodyweight",
    ]);
    expect(
      cardNames(screen.getByRole("group", { name: "프리웨이트 종목" })).slice(0, 4),
    ).toEqual(["벤치 프레스", "인클라인 프레스", "디클라인 프레스", "플라이"]);

    fireEvent.click(
      within(screen.getByRole("group", { name: "장비" })).getByRole("button", {
        name: "Barbell",
      }),
    );

    expect(
      cardNames(screen.getByRole("group", { name: "프리웨이트 종목" })).slice(0, 3),
    ).toEqual(["벤치 프레스", "인클라인 벤치 프레스", "디클라인 벤치 프레스"]);
  });

  it("운동을 누르면 장비가 브랜드 자리에 들어가서 바로 선택된다", () => {
    openFreeWeight();

    fireEvent.click(
      within(screen.getByRole("group", { name: "장비" })).getByRole("button", {
        name: "Barbell",
      }),
    );
    fireEvent.click(
      within(screen.getByRole("group", { name: "프리웨이트 종목" })).getByRole(
        "button",
        { name: "벤치 프레스" },
      ),
    );

    expect(replace).toHaveBeenCalledTimes(1);
    const href = replace.mock.calls[0][0] as string;
    expect(Object.fromEntries(new URLSearchParams(href.slice(2)))).toEqual({
      part: "가슴",
      exercise: "벤치 프레스",
      brand: "Barbell",
    });
  });
});

describe("운동 검색", () => {
  beforeEach(() => {
    replace.mockClear();
    stored.log = [];
  });
  const search = (query: string) =>
    fireEvent.change(screen.getByRole("textbox", { name: "운동 검색" }), { target: { value: query } });

  it("검색하면 결과가 나오고, 누르면 그 머신이 바로 선택된다", () => {
    render(<RecordScreen />);
    search("짐80 neck press");

    expect(screen.queryByRole("group", { name: "머신 카테고리" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Pure Kraft Neck Press/ }));

    const url = new URL(replace.mock.calls[0][0], "http://localhost");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      part: "어깨",
      exercise: "숄더 프레스",
      brand: "Gym80",
      model: "Pure Kraft Neck Press (4371)",
    });
  });

  it("부위로 좁히고, 검색어를 지우면 단계별 화면으로 돌아간다", () => {
    render(<RecordScreen />);
    search("스타트랙");

    const parts = screen.getByRole("group", { name: "검색 결과 부위" });
    fireEvent.click(within(parts).getByRole("button", { name: "복근" }));
    const results = within(screen.getByRole("region", { name: "검색 결과" })).getAllByRole("listitem");
    expect(results.every((item) => item.textContent?.includes("Star Trac · ") && item.textContent.includes("복근"))).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "검색어 지우기" }));
    expect(screen.getByRole("group", { name: "머신 카테고리" })).toBeInTheDocument();
  });

  it("맞는 운동이 없으면 없다고 알려 준다", () => {
    render(<RecordScreen />);
    search("없는머신");
    expect(screen.getByRole("status")).toHaveTextContent("검색 결과가 없어요");
  });
});

describe("드랍세트 기록", () => {
  it("드랍 추가를 누르면 마지막 세트가 카드로 묶이고, 다음 세트는 카드 밖에 이어진다", () => {
    stored.log = [];
    stored.update.mockClear();
    stored.params = "part=어깨&exercise=레터럴 레이즈&brand=Dumbbell";
    render(<RecordScreen />);
    const type = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });

    type("1세트 무게", "10");
    type("1세트 횟수", "12");
    fireEvent.click(screen.getByRole("button", { name: "드랍 추가" }));
    type("1세트 드랍 1 무게", "7.5");
    type("1세트 드랍 1 횟수", "8");

    const card = screen.getByRole("listitem", { name: "1세트 드랍세트" });
    expect(card).toHaveTextContent("DROP ×1");
    expect(card).toHaveTextContent("20회 · 180kg");

    fireEvent.click(screen.getByRole("button", { name: "세트 추가" }));
    type("2세트 무게", "10");
    type("2세트 횟수", "10");
    expect(within(card).queryByLabelText("2세트 무게")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    expect(stored.update.mock.calls[0][0]([])[0].sets).toEqual([
      { weightKg: 10, reps: 12 },
      { weightKg: 7.5, reps: 8, drop: true },
      { weightKg: 10, reps: 10 },
    ]);
    stored.params = "";
  });
});

describe("행잉 레그 레이즈 기록", () => {
  it("무게 칸 대신 몸무게를 한 번 적고, 모든 세트에 그 무게로 저장한다", () => {
    stored.log = [];
    stored.update.mockClear();
    stored.params = "part=복근&exercise=행잉 레그 레이즈&brand=Bodyweight";
    render(<RecordScreen />);

    expect(screen.queryByLabelText("1세트 무게")).not.toBeInTheDocument();
    const type = (label: string, value: string) => {
      const input = screen.getByLabelText(label);
      fireEvent.change(input, { target: { value } });
      fireEvent.blur(input);
    };
    type("1세트 횟수", "12");
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled();
    type("몸무게", "62");
    fireEvent.click(screen.getByRole("button", { name: "세트 추가" }));
    type("2세트 횟수", "10");
    fireEvent.click(screen.getByRole("button", { name: "저장" }));

    const saved = stored.update.mock.calls[0][0]([]);
    expect(saved[0].sets).toEqual([
      { weightKg: 62, reps: 12 },
      { weightKg: 62, reps: 10 },
    ]);
    stored.params = "";
  });
});
