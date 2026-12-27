"use client";

import { ArrowDownIcon, MinusIcon, PlusIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { BrandLogo } from "@/components/brand-logo";
import { ConfirmButton } from "@/components/confirm-button";
import { MachineImage } from "@/components/machine-image";
import { NumberField } from "@/components/number-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InputGroupButton } from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  KINDS,
  PARTS,
  brandLogo,
  brandsIn,
  categoriesOf,
  hasVideo,
  howToSteps,
  imageOf,
  modelsIn,
  modelsOf,
  freeWeightImageSource,
  isEquipment,
  equipmentOf,
  freeWeightExercises,
  partsOf,
  pickerExercisesOf,
  pickerExerciseOf,
  pickerLabel,
  smithVariants,
  sideVariants,
  type Equipment,
  type ExerciseKind,
  type MachineCategory,
  isAssisted,
  usesBodyWeight,
} from "@/features/catalog";
import {
  formatWeight,
  fromDisplayWeight,
  useWeightUnit,
  type WeightUnit,
} from "@/features/weight-unit";
import {
  appendDropSet,
  appendSet,
  bestSession,
  bodyKgOf,
  latestBodyKg,
  ownWeightKgOf,
  withBodyKg,
  withOwnWeight,
  compareSet,
  matchPreviousSets,
  clearDraft,
  findWorkout,
  getDraft,
  groupDrops,
  insertWarmupSet,
  isRecorded,
  previousSession,
  recordedSets,
  removeWorkout,
  saveSets,
  sessionsOf,
  setDraft,
  setLabels,
  totalVolumeKg,
  useWorkoutLog,
  withoutBlankSets,
  withoutSet,
  workingSets,
  workoutsOn,
  type WorkoutSet,
} from "@/features/workout-log";
import { formatDateLabel } from "@/lib/date";
import { loadKg } from "@/lib/load";
import { useToday } from "@/lib/use-today";
import { cn } from "@/lib/utils";

import {
  parseRecordLink,
  recordHref,
  type RecordSelection,
} from "../record-link";

import { ExerciseSearchField, ExerciseSearchResults } from "./exercise-search";
import { DROP_TEXT } from "../drop-style";
import { useMachineBase } from "../use-machine-base";
import { formatVolume, VolumeComparison, VolumeDiff } from "../volume-diff";

export function RecordScreen() {
  const today = useToday();
  const params = useSearchParams();
  const router = useRouter();
  const [log] = useWorkoutLog();

  if (!today) return null;
  const { date, selected, pick } = parseRecordLink(params, today);
  const picking = !selected || pick;

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-7">
      <div className={cn(!picking && "hidden lg:block")}>
        <ExercisePicker
          key={
            selected
              ? `${selected.exercise}|${selected.brand}|${selected.model}`
              : "none"
          }
          selected={selected}
          log={log}
          onSelect={(choice) =>
            router.replace(recordHref({ ...choice, date }, today))
          }
        />
      </div>
      {selected ? (
        // 좁은 화면에서 운동을 고르는 중에는 이전 운동의 입력 화면을 숨긴다. 넓은 화면은 옆에 나란히 보여 준다.
        <div className={cn(picking && "hidden lg:block")}>
          <WorkoutPanel
            key={`${date}|${selected.exercise}|${selected.brand}|${selected.model}`}
            selected={selected}
            date={date}
            today={today}
            onNavigate={(link) => router.replace(recordHref(link, today))}
          />
        </div>
      ) : (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground lg:mt-0">
          머신 브랜드를 고르면 세트를 기록할 수 있어요.
        </p>
      )}
    </div>
  );
}

function ExercisePicker({
  selected,
  log,
  onSelect,
}: {
  selected: RecordSelection | null;
  log: ReturnType<typeof useWorkoutLog>[0];
  onSelect: (selection: RecordSelection) => void;
}) {
  const selectedEquipment =
    selected && isEquipment(selected.brand) ? selected.brand : null;
  const [kind, setKind] = useState<ExerciseKind>(
    selectedEquipment ? "Free Weight" : "Machine",
  );
  const [part, setPart] = useState(selected?.part ?? PARTS[0]);
  const [exercise, setExercise] = useState(() =>
    selected && !selectedEquipment
      ? pickerExerciseOf(selected.exercise)
      : exercisesByUse(log, part)[0],
  );
  const [category, setCategory] = useState<MachineCategory>(() => {
    const model =
      selected && !selectedEquipment
        ? modelsOf(selected.exercise, selected.brand).find(
            (m) => m.name === selected.model,
          )
        : undefined;
    return model?.category ?? categoriesOf(exercise)[0];
  });
  // 브랜드를 누르면 그 브랜드의 머신 모델을 고르는 창을 연다.
  const [openBrand, setOpenBrand] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<Equipment>(
    selectedEquipment ?? equipmentOf(part)[0],
  );
  const [query, setQuery] = useState("");

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <ExerciseSearchField value={query} onChange={setQuery} />
        {/* 검색하는 동안에는 단계별로 고르는 화면 대신 결과를 보여 준다. 검색어를 지우면 보던 단계로 돌아간다. */}
        {query.trim() ? (
          <ExerciseSearchResults
            key={query.trim()}
            query={query}
            selected={selected}
            countOf={(hit) =>
              countSessions(log, hit.exercise, hit.brand, hit.model)
            }
            onSelect={(choice) => {
              setQuery("");
              onSelect(choice);
            }}
          />
        ) : (
          <>
            <section className="flex flex-col gap-2">
              <h2 className="text-xs font-medium text-muted-foreground">분류</h2>
              <ToggleGroup
                variant="outline"
                spacing={1}
                className="flex-wrap"
                aria-label="분류"
                value={[kind]}
                onValueChange={(value) => {
                  if (!value[0]) return;
                  setKind(value[0] as ExerciseKind);
                  setOpenBrand(null);
                }}
              >
                {KINDS.map((name) => (
                  <ToggleGroupItem key={name} value={name}>
                    {name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </section>
            <section className="flex flex-col gap-2">
              <h2 className="text-xs font-medium text-muted-foreground">부위</h2>
              <ToggleGroup
                variant="outline"
                spacing={1}
                className="flex-wrap"
                aria-label="부위"
                value={[part]}
                onValueChange={(value) => {
                  if (!value[0]) return;
                  const first = exercisesByUse(log, value[0])[0];
                  setPart(value[0]);
                  setExercise(first);
                  setCategory(categoriesOf(first)[0]);
                  setOpenBrand(null);
                  setEquipment(equipmentOf(value[0])[0]);
                }}
              >
                {partsOf(kind).map((name) => (
                  <ToggleGroupItem key={name} value={name}>
                    {name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </section>
            {kind === "Free Weight" ? (
              <>
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-medium text-muted-foreground">
                    장비
                  </h2>
                  <ToggleGroup
                    variant="outline"
                    spacing={1}
                    className="flex-wrap"
                    aria-label="장비"
                    value={[equipment]}
                    onValueChange={(value) =>
                      value[0] && setEquipment(value[0] as Equipment)
                    }
                  >
                    {equipmentOf(part).map((name) => (
                      <ToggleGroupItem key={name} value={name}>
                        {name}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </section>
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-medium text-muted-foreground">
                    종목
                  </h2>
                  <div
                    role="group"
                    aria-label="프리웨이트 종목"
                    className="grid grid-cols-2 gap-2"
                  >
                    {mostRecorded(
                      freeWeightExercises(part, equipment),
                      (name) =>
                        sessionsOf(log, {
                          exercise: name,
                          brand: equipment,
                          model: "",
                        }).length,
                    ).map(({ item: name, count }) => {
                      const on =
                        selected?.exercise === name && selected.brand === equipment;
                      return (
                        <button
                          key={name}
                          type="button"
                          aria-label={name}
                          aria-pressed={on}
                          onClick={() =>
                            onSelect({
                              part,
                              exercise: name,
                              brand: equipment,
                              model: "",
                            })
                          }
                          className="flex flex-col gap-1.5 rounded-lg border bg-card p-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 hover:bg-muted aria-pressed:bg-muted"
                        >
                          <MachineImage
                            brand={equipment}
                            alt={`${name} ${equipment}`}
                            src={imageOf(name, equipment)?.src}
                            className="aspect-[4/3] w-full text-sm"
                          />
                          <span className="px-0.5 text-sm font-semibold">
                            {name}
                          </span>
                          <span className="px-0.5 pb-0.5 text-xs text-muted-foreground">
                            {count ? `기록 ${count}회` : "기록 없음"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            ) : (
              <>
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-medium text-muted-foreground">
                    종목
                  </h2>
                  <ToggleGroup
                    variant="outline"
                    spacing={1}
                    className="flex-wrap"
                    aria-label="종목"
                    value={[exercise]}
                    onValueChange={(value) => {
                      if (!value[0]) return;
                      setExercise(value[0]);
                      setCategory(categoriesOf(value[0])[0]);
                      setOpenBrand(null);
                    }}
                  >
                    {exercisesByUse(log, part).map((name) => (
                      <ToggleGroupItem key={name} value={name}>
                        {pickerLabel(name)}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </section>
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-medium text-muted-foreground">
                    머신 카테고리
                  </h2>
                  <ToggleGroup
                    variant="outline"
                    spacing={1}
                    className="flex-wrap"
                    aria-label="머신 카테고리"
                    value={[category]}
                    onValueChange={(value) => {
                      if (!value[0]) return;
                      setCategory(value[0] as MachineCategory);
                      setOpenBrand(null);
                    }}
                  >
                    {categoriesOf(exercise).map((name) => (
                      <ToggleGroupItem key={name} value={name}>
                        {name}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </section>
                <section className="flex flex-col gap-2">
                  <h2 className="text-xs font-medium text-muted-foreground">
                    머신 브랜드
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {mostRecorded(brandsIn(exercise, category), (brand) =>
                      modelsIn(exercise, brand, category).reduce(
                        (sum, model) =>
                          sum + countSessions(log, exercise, brand, model.name),
                        0,
                      ),
                    ).map(({ item: brand, count }) => {
                      const models = modelsIn(exercise, brand, category);
                      return (
                        <button
                          key={brand}
                          type="button"
                          aria-pressed={
                            selected?.brand === brand &&
                            pickerExerciseOf(selected.exercise) === exercise
                          }
                          onClick={() => setOpenBrand(brand)}
                          className="flex flex-col gap-0.5 rounded-lg border bg-card p-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 hover:bg-muted aria-pressed:bg-muted"
                        >
                          <BrandLogo
                            brand={brand}
                            src={brandLogo(brand)}
                            className="mb-1.5 aspect-[3/1] w-full max-w-32"
                          />
                          <span className="text-sm font-semibold">{brand}</span>
                          <span className="text-xs text-muted-foreground">
                            머신 {models.length}종 ·{" "}
                            {count ? `기록 ${count}회` : "기록 없음"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
                <Dialog
                  open={openBrand !== null}
                  onOpenChange={(open) => !open && setOpenBrand(null)}
                >
                  {openBrand && (
                    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>{openBrand} 머신 모델</DialogTitle>
                        <DialogDescription>
                          {pickerLabel(exercise)} · {category}
                        </DialogDescription>
                      </DialogHeader>
                      <div
                        role="group"
                        aria-label="머신 모델"
                        className="grid grid-cols-2 gap-2"
                      >
                        {mostRecorded(
                          modelsIn(exercise, openBrand, category),
                          (model) =>
                            countSessions(log, exercise, openBrand, model.name),
                        ).map(({ item: model, count }) => {
                          const on =
                            selected !== null &&
                            pickerExerciseOf(selected.exercise) === exercise &&
                            selected.brand === openBrand &&
                            selected.model === model.name;
                          return (
                            <button
                              key={model.name}
                              type="button"
                              aria-pressed={on}
                              onClick={() => {
                                setOpenBrand(null);
                                onSelect({
                                  part,
                                  exercise,
                                  brand: openBrand,
                                  model: model.name,
                                });
                              }}
                              className="flex flex-col gap-1.5 rounded-lg border bg-card p-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 hover:bg-muted aria-pressed:bg-muted"
                            >
                              <MachineImage
                                brand={openBrand}
                                alt={`${openBrand} ${model.name}`}
                                src={model.src}
                                clip={model.clip}
                                className="aspect-[4/3] w-full text-sm"
                              />
                              <span className="px-0.5 text-sm font-semibold">
                                {model.name}
                              </span>
                              <span className="px-0.5 pb-0.5 text-xs text-muted-foreground">
                                {count ? `기록 ${count}회` : "기록 없음"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </DialogContent>
                  )}
                </Dialog>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** 기록이 많은 순서. 횟수가 같으면 원래 순서를 지킨다. */
function mostRecorded<T>(items: T[], countOf: (item: T) => number) {
  return items
    .map((item) => ({ item, count: countOf(item) }))
    .sort((a, b) => b.count - a.count);
}

/** 부위의 머신 종목을 기록이 많은 순서로 돌려준다. */
function exercisesByUse(
  log: ReturnType<typeof useWorkoutLog>[0],
  part: string,
) {
  return mostRecorded(
    pickerExercisesOf(part),
    (name) =>
      log.filter(
        (workout) =>
          !isEquipment(workout.brand) &&
          pickerExerciseOf(workout.exercise) === name &&
          workingSets(workout).length > 0,
      ).length,
  ).map(({ item }) => item);
}

/** 이 머신으로 기록한 운동일 수. 스미스 머신은 부위의 모든 동작을 합친다. */
function countSessions(
  log: ReturnType<typeof useWorkoutLog>[0],
  exercise: string,
  brand: string,
  model: string,
) {
  const moves = smithVariants(exercise)?.map((move) => move.exercise) ?? [
    exercise,
  ];
  return moves.reduce(
    (sum, move) =>
      sum + sessionsOf(log, { exercise: move, brand, model }).length,
    0,
  );
}

function WorkoutPanel({
  selected,
  date,
  today,
  onNavigate,
}: {
  selected: RecordSelection;
  date: string;
  today: string;
  onNavigate: (link: {
    part?: string;
    exercise?: string;
    brand?: string;
    model?: string;
    date?: string;
    pick?: boolean;
  }) => void;
}) {
  const [log, updateLog] = useWorkoutLog();
  const [unit, setUnit] = useWeightUnit(selected);
  const { baseOf, isEntered, setBase } = useMachineBase();
  const baseKg = baseOf(selected);
  const isPlate =
    !isEquipment(selected.brand) &&
    modelsOf(selected.exercise, selected.brand).find(
      (model) => model.name === selected.model,
    )?.category === "Plate";
  const [guideOpen, setGuideOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const image = imageOf(selected.exercise, selected.brand, selected.model);
  const machineAlt = isEquipment(selected.brand)
    ? `${selected.exercise} ${selected.brand}`
    : `${selected.brand} ${selected.model || selected.exercise}`;

  const target = { ...selected, date };
  const workout = findWorkout(log, target);
  const previous = previousSession(log, selected, date);
  const previousSets = previous ? recordedSets(previous).filter((set) => !set.warmup) : [];
  // 입력 중인 세트는 저장 버튼을 눌러야 기록에 반영한다. 다른 화면에 갔다 와도 이어 쓰도록 임시로 보관해 둔다.
  const [rows, setRows] = useState<WorkoutSet[]>(
    () =>
      getDraft(target) ??
      (workout && workout.sets.length > 0
        ? workout.sets
        : [{ weightKg: null, reps: null }]),
  );
  // 어시스티드 머신은 세트마다 몸무게를 함께 저장해, 나중에 몸무게가 바뀌어도 지난 운동량이 그대로다.
  // 아직 기록이 없는 날은 마지막으로 적은 몸무게를 미리 넣는다.
  const assisted = isAssisted(selected.exercise);
  // 맨몸 종목은 무게를 세트마다 적지 않고, 몸무게 하나를 모든 세트의 무게로 저장한다.
  const ownWeight = usesBodyWeight(selected.exercise);
  const bodyKg = ownWeight
    ? (ownWeightKgOf(rows) ?? ownWeightKgOf(workout?.sets ?? []) ?? latestBodyKg(log, date, usesBodyWeight))
    : assisted
      ? (bodyKgOf(rows) ?? (workout ? undefined : latestBodyKg(log, date, usesBodyWeight)))
      : undefined;
  const sets = ownWeight
    ? withOwnWeight(rows, bodyKg)
    : bodyKg === undefined
      ? rows
      : withBodyKg(rows, bodyKg);
  // 몸무게만 미리 채워진 빈 화면은 바뀐 것이 아니다.
  const dirty =
    JSON.stringify(withoutBlankSets(sets)) !==
    JSON.stringify(workout?.sets ?? []);
  const { date: draftDate, exercise: draftExercise, brand: draftBrand, model: draftModel } = target;
  useEffect(() => {
    const key = { date: draftDate, exercise: draftExercise, brand: draftBrand, model: draftModel };
    if (dirty) setDraft(key, rows);
    else clearDraft(key);
  }, [dirty, rows, draftDate, draftExercise, draftBrand, draftModel]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const labels = setLabels(sets);
  const previousByRow = matchPreviousSets(sets, previous);
  const best = bestSession(log, selected, date, baseKg ?? 0);
  const video = hasVideo(selected.exercise, selected.brand);
  const otherImageSource = isEquipment(selected.brand)
    ? freeWeightImageSource(selected.exercise, selected.brand)
    : undefined;
  // 같은 머신으로 하는 다른 동작(안쪽·바깥쪽, 스미스 머신의 각 동작)을 이 화면에서 바꿔 고른다.
  const variants = isEquipment(selected.brand)
    ? null
    : (sideVariants(selected.exercise, selected.brand, selected.model) ??
      smithVariants(selected.exercise));

  function removeAndShowNext() {
    if (!workout) return;
    const next = removeWorkout(log, workout.id);
    updateLog(() => next);
    const rest = workoutsOn(next, date)[0];
    onNavigate(rest ? { ...rest, date } : { date });
  }

  /** index번째 세트의 입력 줄. 드랍 카드 안에서는 보이는 이름(시작, 드랍 1)과 읽어 주는 이름이 다르다. */
  const setRow = (index: number, card?: { label: string; name: string }) => (
    <SetRow
      label={card?.label ?? labels[index]}
      name={card?.name ?? labels[index]}
      compact={card !== undefined}
      set={sets[index]}
      previousSet={previousByRow[index]}
      unit={unit}
      baseKg={baseKg}
      ownWeight={ownWeight}
      onToggleUnit={() => setUnit(unit === "kg" ? "lb" : "kg")}
      onChange={(patch) =>
        setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)))
      }
      onRemove={() =>
        setRows((current) => {
          const next = withoutSet(current, index);
          return next.length > 0 ? next : [{ weightKg: null, reps: null }];
        })
      }
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
          <button
            type="button"
            aria-label={`${selected.model || selected.exercise} 이미지 크게 보기`}
            onClick={() => setZoomOpen(true)}
            className="shrink-0 cursor-zoom-in rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <MachineImage
              brand={selected.brand}
              src={image?.src}
              clip={image?.clip}
              alt={machineAlt}
              className="h-20 w-28 text-xs"
            />
          </button>
          <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>{selected.model || selected.exercise}</DialogTitle>
                <DialogDescription>
                  {selected.exercise} · {selected.brand}
                </DialogDescription>
              </DialogHeader>
              <MachineImage
                brand={selected.brand}
                src={image?.src}
                clip={image?.clip}
                alt={machineAlt}
                className="aspect-square max-h-[70dvh] w-full"
              />
            </DialogContent>
          </Dialog>
          <div className="min-w-0">
            <h2 className="text-base font-semibold leading-snug">
              {selected.exercise} · {selected.brand}
            </h2>
            {selected.model && (
              <p className="text-sm font-medium text-muted-foreground">
                {selected.model}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {formatDateLabel(date)}
              {date === today && " · 오늘"} 기록
            </p>
          </div>
        </div>
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => onNavigate({ ...selected, date, pick: true })}
          >
            변경
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-expanded={guideOpen}
            onClick={() => setGuideOpen((open) => !open)}
          >
            운동 방법 보기
          </Button>
        </div>
      </div>

      {variants && (
        <ToggleGroup
          variant="outline"
          spacing={1}
          className="flex-wrap"
          aria-label="운동 동작"
          value={[selected.exercise]}
          onValueChange={(value) =>
            value[0] &&
            onNavigate({ ...selected, exercise: value[0], date })
          }
        >
          {variants.map((side) => (
            <ToggleGroupItem key={side.exercise} value={side.exercise}>
              {side.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      {guideOpen && (
        <Card size="sm" aria-label="운동 방법">
          <CardHeader>
            <CardTitle>{selected.exercise} 운동 방법</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <MachineImage
              brand={
                video
                  ? `${selected.brand} ${selected.exercise} 영상`
                  : `${selected.brand} ${selected.exercise}`
              }
              src={
                imageOf(selected.exercise, selected.brand, selected.model)?.src
              }
              clip={
                imageOf(selected.exercise, selected.brand, selected.model)?.clip
              }
              alt={
                isEquipment(selected.brand)
                  ? `${selected.exercise} ${selected.brand}`
                  : undefined
              }
              className="aspect-video w-full text-sm"
            />
            {isEquipment(selected.brand) && (
              <p className="text-xs text-muted-foreground">
                {otherImageSource ? (
                  `운동 그림: ${otherImageSource}`
                ) : (
                  <>
                    운동 그림: Everkinetic, wger (
                    <a
                      href="https://creativecommons.org/licenses/by-sa/4.0/"
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      CC BY-SA 4.0
                    </a>
                    )
                  </>
                )}
              </p>
            )}
            <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
              {howToSteps(selected.exercise, selected.brand).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => setGuideOpen(false)}
            >
              닫기
            </Button>
          </CardContent>
        </Card>
      )}

      {(assisted || ownWeight) && (
        <div className="flex items-center gap-3">
          <span className="shrink-0 text-sm font-medium">몸무게</span>
          <div className="w-44">
            <NumberField
              label="몸무게"
              value={bodyKg ?? null}
              suffix={
                ownWeight ? (
                  <UnitButton unit={unit} onToggle={() => setUnit(unit === "kg" ? "lb" : "kg")} />
                ) : (
                  unit
                )
              }
              inputMode="decimal"
              placeholder="입력"
              resetKey={unit}
              toText={(value) => (value === null ? "" : formatWeight(value, unit))}
              fromText={(text) => {
                const value = Number(text.trim().replace(",", "."));
                return text.trim() === "" || Number.isNaN(value) || value <= 0
                  ? null
                  : fromDisplayWeight(value, unit);
              }}
              onCommit={(kg) =>
                setRows((current) =>
                  ownWeight
                    ? current.map((row) => ({ ...row, weightKg: kg }))
                    : withBodyKg(current, kg),
                )
              }
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {ownWeight
              ? bodyKg === undefined
                ? "적어야 저장할 수 있어요"
                : "모든 세트에 들어가요"
              : bodyKg === undefined
                ? "적으면 보조 무게를 빼요"
                : "세트 무게를 여기서 빼요"}
          </span>
        </div>
      )}

      {isPlate && (
        <div className="flex items-center gap-3">
          <span className="shrink-0 text-sm font-medium">기본 머신 무게</span>
          <div className="w-44">
            <NumberField
              label="기본 머신 무게"
              value={baseKg}
              suffix={unit}
              inputMode="decimal"
              placeholder="없음"
              resetKey={unit}
              toText={(value) => (value === null ? "" : formatWeight(value, unit))}
              fromText={(text) => {
                const value = Number(text.trim().replace(",", "."));
                return text.trim() === "" || Number.isNaN(value) || value < 0
                  ? null
                  : fromDisplayWeight(value, unit);
              }}
              onCommit={(kg) => setBase(selected, kg)}
            />
          </div>
          {baseKg !== null && !isEntered(selected) && (
            <span className="text-xs text-muted-foreground">공개 제원값</span>
          )}
        </div>
      )}

      <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
        {previous
          ? `지난 기록 · ${formatDateLabel(previous.date)} — ${previousSets
              .map((set, index) => `${index === 0 ? "" : set.drop ? " → " : ", "}${formatWeight(set.weightKg, unit)}×${set.reps}`)
              .join("")}`
          : "첫 기록이에요. 비교할 지난 기록이 아직 없어요."}
      </p>

      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => setRows((current) => insertWarmupSet(current))}
      >
        <PlusIcon data-icon="inline-start" />
        Warm-up
      </Button>

      <ul className="flex flex-col gap-3">
        {groupDrops(sets).map(([start, ...drops]) =>
          drops.length === 0 ? (
            <li key={start}>{setRow(start)}</li>
          ) : (
            <li
              key={start}
              aria-label={`${labels[start]} 드랍세트`}
              className="flex flex-col gap-2 rounded-lg border border-orange-300 bg-orange-50 p-2.5 dark:border-orange-900 dark:bg-orange-950/30"
            >
              <p className="flex items-center gap-2 text-sm font-bold">
                {labels[start]}
                <span className="rounded bg-orange-700 px-1.5 py-0.5 text-[0.6875rem] leading-none text-white">
                  DROP ×{drops.length}
                </span>
                <span className="ml-auto text-xs font-medium text-muted-foreground tabular-nums">
                  {[start, ...drops].reduce((sum, index) => sum + (sets[index].reps ?? 0), 0)}회 ·{" "}
                  {formatVolume(totalVolumeKg([start, ...drops].map((index) => sets[index]), baseKg ?? 0), unit)}
                </span>
              </p>
              {setRow(start, { label: "시작", name: labels[start] })}
              {drops.map((index) => (
                <div key={index}>
                  {setRow(index, { label: labels[index], name: `${labels[start]} ${labels[index]}` })}
                </div>
              ))}
            </li>
          ),
        )}
      </ul>

      <div className={cn("grid gap-2", !ownWeight && "grid-cols-2")}>
        <Button
          size="lg"
          variant="outline"
          onClick={() => setRows((current) => appendSet(current))}
        >
          <PlusIcon data-icon="inline-start" />
          세트 추가
        </Button>
        {/* 몸무게로 하는 종목은 낮출 무게가 없다. */}
        {!ownWeight && (
          <Button
            size="lg"
            variant="outline"
            className={DROP_TEXT}
            onClick={() => setRows((current) => appendDropSet(current))}
          >
            <ArrowDownIcon data-icon="inline-start" />
            드랍 추가
          </Button>
        )}
      </div>

      <TotalVolume
        currentKg={totalVolumeKg(sets, baseKg ?? 0)}
        previous={previous && { date: previous.date, kg: totalVolumeKg(previous.sets, baseKg ?? 0) }}
        best={best && { date: best.date, kg: totalVolumeKg(best.sets, baseKg ?? 0) }}
        unit={unit}
      />

      <Button
        size="lg"
        disabled={!dirty || (ownWeight && bodyKg === undefined)}
        onClick={() => {
          const saved = withoutBlankSets(sets);
          updateLog((current) => saveSets(current, target, sets));
          setRows(
            saved.length > 0 ? saved : [{ weightKg: null, reps: null }],
          );
        }}
      >
        {dirty ? "저장" : "저장됨"}
      </Button>
      {workout && recordedSets(workout).length > 0 && (
        <ConfirmButton
          size="lg"
          className="text-destructive"
          confirmLabel="한 번 더 눌러 삭제"
          onConfirm={removeAndShowNext}
        >
          이 운동 기록 삭제
        </ConfirmButton>
      )}
      <p className="text-center text-xs text-muted-foreground">
        {dirty
          ? "저장 버튼을 눌러야 기록에 반영돼요"
          : `${date === today ? "오늘" : formatDateLabel(date)} 기록에 저장돼 있어요`}
      </p>
    </div>
  );
}

/** 이 운동의 모든 세트를 합친 운동량을 이전·최고 운동일의 합계와 비교한다. 입력하는 대로 바로 바뀐다. */
function TotalVolume({
  currentKg,
  previous,
  best,
  unit,
}: {
  currentKg: number;
  previous: { date: string; kg: number } | undefined;
  best: { date: string; kg: number } | undefined;
  unit: WeightUnit;
}) {
  return (
    <div
      aria-label="총 운동량"
      className="flex flex-col gap-1 rounded-lg border bg-card px-3 py-2.5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">총 운동량</span>
        <span className="text-lg font-bold tabular-nums">
          {formatVolume(currentKg, unit)}
        </span>
      </div>
      {previous ? (
        <VolumeComparison label="이전" {...previous} currentKg={currentKg} unit={unit} />
      ) : (
        <p className="text-xs text-muted-foreground">지난 기록 없음</p>
      )}
      {best && <VolumeComparison label="Max" {...best} currentKg={currentKg} unit={unit} />}
    </div>
  );
}

function UnitButton({ unit, onToggle }: { unit: WeightUnit; onToggle: () => void }) {
  return (
    <InputGroupButton
      variant="outline"
      aria-label={`무게 단위 ${unit}. 누르면 ${unit === "kg" ? "lb" : "kg"}로 바꿔요`}
      onClick={onToggle}
    >
      {unit}
    </InputGroupButton>
  );
}

function SetRow({
  label,
  name,
  compact,
  set,
  previousSet,
  unit,
  baseKg,
  ownWeight,
  onToggleUnit,
  onChange,
  onRemove,
}: {
  /** 줄 앞에 보이는 이름. */
  label: string;
  /** 입력 칸과 삭제 버튼을 읽어 줄 때 쓰는 이름. */
  name: string;
  /** 카드 안이라 폭이 좁다. */
  compact: boolean;
  set: WorkoutSet;
  previousSet: { weightKg: number; reps: number } | undefined;
  unit: WeightUnit;
  baseKg: number | null;
  /** 무게 칸 없이 횟수만 적는 종목. 무게는 위에 적은 몸무게다. */
  ownWeight: boolean;
  onToggleUnit: () => void;
  onChange: (patch: Partial<WorkoutSet>) => void;
  onRemove: () => void;
}) {
  const diff =
    !set.warmup && isRecorded(set) ? compareSet(set, previousSet, baseKg ?? 0) : null;
  const blank = set.weightKg === null && set.reps === null;

  return (
    <div
      className={cn(
        "grid items-center gap-x-2 gap-y-1",
        ownWeight
          ? "grid-cols-[4rem_1fr_3.5rem]"
          : compact
            ? "grid-cols-[2.75rem_1fr_1fr_3rem]"
            : "grid-cols-[4rem_1fr_1fr_3.5rem]",
      )}
    >
      <span className={cn("whitespace-nowrap text-sm font-bold", set.drop ? DROP_TEXT : "text-muted-foreground")}>
        {label}
      </span>
      {!ownWeight && <NumberField
        label={`${name} 무게`}
        value={set.weightKg}
        suffix={<UnitButton unit={unit} onToggle={onToggleUnit} />}
        inputMode="decimal"
        placeholder={
          previousSet ? formatWeight(previousSet.weightKg, unit) : "무게"
        }
        resetKey={unit}
        toText={(value) => (value === null ? "" : formatWeight(value, unit))}
        fromText={(text) => {
          const value = Number(text.trim().replace(",", "."));
          return text.trim() === "" || Number.isNaN(value)
            ? null
            : fromDisplayWeight(value, unit);
        }}
        onCommit={(value) => onChange({ weightKg: value })}
      />}
      <NumberField
        label={`${name} 횟수`}
        value={set.reps}
        suffix="회"
        inputMode="numeric"
        placeholder={previousSet ? String(previousSet.reps) : "횟수"}
        resetKey="reps"
        toText={(value) => (value === null ? "" : String(value))}
        fromText={(text) => {
          const value = Number(text.trim());
          return text.trim() === "" || Number.isNaN(value)
            ? null
            : Math.round(value);
        }}
        onCommit={(value) => onChange({ reps: value })}
      />
      <ConfirmButton
        variant="outline"
        className="h-10 w-full text-destructive"
        aria-label={`${name} 삭제`}
        confirmLabel="삭제"
        immediate={blank}
        onConfirm={onRemove}
      >
        <MinusIcon />
      </ConfirmButton>
      <p className="col-start-2 -col-end-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        {(baseKg !== null || set.bodyKg !== undefined) && set.weightKg !== null && (
          <span className="font-semibold text-foreground">
            {set.bodyKg === undefined ? "합계" : "실제"} {formatWeight(loadKg({ weightKg: set.weightKg, bodyKg: set.bodyKg }, baseKg ?? 0), unit)}
            {unit}
          </span>
        )}
        {previousSet ? (
          <>
            <span>
              이전 {formatWeight(previousSet.weightKg, unit)}
              {unit} × {previousSet.reps}
            </span>
            {diff && (
              <VolumeDiff label="운동량" kg={diff.volumeDiffKg} unit={unit} />
            )}
          </>
        ) : (
          !set.warmup && !set.drop && <span>지난 기록 없음</span>
        )}
      </p>
    </div>
  );
}
