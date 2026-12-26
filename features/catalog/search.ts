import { PARTS, brandsOf, imageOf, modelsOf, pickerExercisesOf } from "./data";
import { equipmentOf, freeWeightExercises, freeWeightParts } from "./free-weight";
import type { MachineCategory } from "./models";
import { pickerLabel } from "./smith";

export type ExerciseHit = {
  part: string;
  exercise: string;
  /** 머신 브랜드. 프리웨이트는 장비 이름이다. */
  brand: string;
  /** 머신 모델 이름. 프리웨이트는 빈 문자열이다. */
  model: string;
  /** 화면에 보여 줄 종목 이름. */
  label: string;
  /** 프리웨이트는 없다. */
  category?: MachineCategory;
  src?: string;
  clip?: string;
  /** 검색어 전체가 이름 하나에 그대로 들어 있으면 true. 단어가 흩어져 맞은 결과보다 앞에 둔다. */
  exact: boolean;
};

/** 브랜드와 장비를 한글로 찾을 때 쓰는 이름. 흔히 쓰는 다른 표기도 함께 둔다. */
const KOREAN_NAMES: Record<string, string[]> = {
  "Hammer Strength": ["해머 스트렝스", "햄머 스트렝스", "해머 스트랭스"],
  "Life Fitness": ["라이프 피트니스", "라이프 휘트니스"],
  Technogym: ["테크노짐"],
  Cybex: ["사이벡스", "싸이벡스"],
  Gym80: ["짐80", "짐에이티"],
  Prime: ["프라임"],
  Nautilus: ["노틸러스"],
  Matrix: ["매트릭스"],
  Precor: ["프리코", "프리커"],
  Atlantis: ["아틀란티스"],
  Hoist: ["호이스트"],
  Panatta: ["파나타"],
  "Star Trac": ["스타트랙", "스타트렉"],
  Newtech: ["뉴텍", "뉴테크"],
  Paramount: ["파라마운트"],
  Lexco: ["렉스코"],
  "Body-Solid": ["바디솔리드", "보디솔리드"],
  "Arsenal Strength": ["아스날 스트렝스", "아스널 스트렝스"],
  "True Fitness": ["트루 피트니스"],
  "Booty Builder": ["부티빌더", "부타빌더"],
  "Rogers Athletic": ["로저스 애슬레틱"],
  DHZ: ["디에이치지"],
  Watson: ["왓슨"],
  Keiser: ["카이저"],
  Freemotion: ["프리모션"],
  Impulse: ["임펄스"],
  Drax: ["드랙스"],
  TKO: ["티케이오"],
  Gymleco: ["짐레코"],
  Dumbbell: ["덤벨"],
  Barbell: ["바벨"],
  Cable: ["케이블"],
  Bodyweight: ["맨몸"],
};

/** 대소문자, 띄어쓰기, 기호와 흔한 표기 차이를 없앤다. 한글을 치는 도중의 낱자(ㄱ, ㅏ)도 뺀다. */
function normalize(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]|[ㄱ-ㅣ]/gu, "")
    .replaceAll("랫", "렛")
    .replaceAll("래터럴", "레터럴");
}

type Entry = { hit: Omit<ExerciseHit, "exact">; fields: string[] };

function entryOf(hit: Omit<ExerciseHit, "exact">): Entry {
  const names = [hit.brand, ...(KOREAN_NAMES[hit.brand] ?? []), hit.model, hit.label, hit.part, hit.category ?? ""];
  return { hit, fields: names.map(normalize).filter(Boolean) };
}

function buildEntries(): Entry[] {
  const machines = PARTS.flatMap((part) =>
    pickerExercisesOf(part).flatMap((exercise) =>
      brandsOf(exercise).flatMap((brand) =>
        modelsOf(exercise, brand).map(({ name, category, src, clip }) =>
          entryOf({ part, exercise, brand, model: name, label: pickerLabel(exercise), category, src, clip }),
        ),
      ),
    ),
  );
  const freeWeights = freeWeightParts().flatMap((part) =>
    equipmentOf(part).flatMap((equipment) =>
      freeWeightExercises(part, equipment).map((exercise) =>
        entryOf({ part, exercise, brand: equipment, model: "", label: exercise, src: imageOf(exercise, equipment)?.src }),
      ),
    ),
  );
  return [...machines, ...freeWeights];
}

let entries: Entry[] | undefined;

/**
 * 브랜드, 머신 모델, 종목, 부위, 카테고리 이름으로 운동을 찾는다. 띄어 쓴 단어가 모두 들어 있어야 한다.
 * 예: "스타트랙 글루트", "neck press", "숄더프레스 plate"
 */
export function searchExercises(query: string): ExerciseHit[] {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  if (words.length === 0) return [];
  const phrase = normalize(query);
  entries ??= buildEntries();
  const hits = entries
    .filter(({ fields }) => fields.includes(phrase) || words.every((word) => fields.some((field) => field.includes(word))))
    .map(({ hit, fields }) => ({ ...hit, exact: fields.some((field) => field.includes(phrase)) }));
  return [...hits.filter((hit) => hit.exact), ...hits.filter((hit) => !hit.exact)];
}
