"use client";

import { ChevronLeftIcon, ChevronRightIcon, CrownIcon, MinusIcon, PlusIcon } from "lucide-react";
import { Jua } from "next/font/google";
import { useState } from "react";

import { ConfirmButton } from "@/components/confirm-button";
import { MachineImage } from "@/components/machine-image";
import { NumberField } from "@/components/number-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { PARTS, imageOf, isEquipment, usesBodyWeight } from "@/features/catalog";
import { formatWeight, fromDisplayWeight, useUnitOf, type WeightUnit } from "@/features/weight-unit";
import {
  addSet,
  bestSession,
  compareSet,
  datesWithRecords,
  dayVolumeKg,
  isRecorded,
  matchPreviousSets,
  ownWeightKgOf,
  partsByWorkoutCount,
  previousSession,
  removeSet,
  removeWorkout,
  setLabel,
  setNumbers,
  setSetValue,
  totalVolumeKg,
  useWorkoutLog,
  workoutsOn,
  type Workout,
} from "@/features/workout-log";
import { formatDateLabel, monthCells, parseISODate } from "@/lib/date";
import { useToday } from "@/lib/use-today";
import { cn } from "@/lib/utils";

import { useMachineBase } from "../use-machine-base";
import { formatVolume, VolumeComparison, VolumeDiff } from "../volume-diff";

const WEEKDAYS = [...("일월화수목금토")];

// 하루 합계는 단위가 다른 운동을 함께 더하므로 저장 단위인 kg로 보여 준다.
const formatTotal = (kg: number) => `${Math.round(kg).toLocaleString()}kg`;

// 날짜 아래 부위 이름에만 쓰는 둥근 글꼴. 굵기가 하나뿐이라 따로 굵게 하지 않는다.
const partFont = Jua({ weight: "400", subsets: ["latin"] });

// 부위마다 다른 배경색. 글자는 모두 흰색이라 흰 글자가 잘 보이는 진한 색만 쓴다.
const PART_BACKGROUND: Record<string, string> = {
  가슴: "bg-red-700",
  등: "bg-blue-700",
  어깨: "bg-amber-700",
  하체: "bg-green-700",
  팔: "bg-purple-700",
  복근: "bg-teal-700",
};

export function CalendarScreen() {
  const today = useToday();
  const [log] = useWorkoutLog();
  const { baseOf } = useMachineBase();
  const [month, setMonth] = useState<{ year: number; month: number } | null>(null);
  const [selected, setSelected] = useState<string | null | undefined>(undefined);
  const [editing, setEditing] = useState<string | null>(null);

  if (!today) return null;

  const base = parseISODate(today);
  const shown = month ?? { year: base.getFullYear(), month: base.getMonth() };
  const day = selected === undefined ? today : selected;
  const recordedDates = datesWithRecords(log);

  function move(delta: number) {
    const next = new Date(shown.year, shown.month + delta, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
    setSelected(null);
    setEditing(null);
  }

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-7">
      <Card>
        <CardContent className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" aria-label="이전 달" onClick={() => move(-1)}>
              <ChevronLeftIcon />
            </Button>
            <h2 className="text-base font-semibold">
              {shown.year}년 {shown.month + 1}월
            </h2>
            <Button variant="ghost" size="icon" aria-label="다음 달" onClick={() => move(1)}>
              <ChevronRightIcon />
            </Button>
          </div>
          <div className="-mx-2 grid grid-cols-7 gap-0.5 text-center sm:mx-0">
            {WEEKDAYS.map((name) => (
              <span key={name} className="py-1 text-xs font-semibold text-muted-foreground">
                {name}
              </span>
            ))}
            {monthCells(shown.year, shown.month).map((iso, index) =>
              iso === null ? (
                <span key={`blank-${index}`} aria-hidden="true" />
              ) : (
                <DayCell
                  key={iso}
                  iso={iso}
                  isToday={iso === today}
                  isSelected={iso === day}
                  hasRecord={recordedDates.has(iso)}
                  // 그날 기록이 있는 부위와 운동 수를, 수가 많은 순서로 한 번씩만 보여 준다.
                  parts={partsByWorkoutCount(log, iso, PARTS)}
                  totalKg={dayVolumeKg(log, iso, baseOf)}
                  onSelect={() => {
                    setSelected(iso);
                    setEditing(null);
                  }}
                />
              )
            )}
          </div>
          <ul
            aria-label="부위 색상"
            className="mt-1 flex flex-wrap justify-center gap-1.5 border-t pt-3"
          >
            {PARTS.map((part) => (
              <li
                key={part}
                className={cn(partFont.className, "rounded-sm px-2 py-0.5 text-xs leading-tight text-white", PART_BACKGROUND[part])}
              >
                {part}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <DayRecords date={day} editing={editing} onEdit={setEditing} />
    </div>
  );
}

function DayCell({
  iso,
  isToday,
  isSelected,
  hasRecord,
  parts,
  totalKg,
  onSelect,
}: {
  iso: string;
  isToday: boolean;
  isSelected: boolean;
  hasRecord: boolean;
  parts: { part: string; count: number }[];
  totalKg: number;
  onSelect: () => void;
}) {
  const dayNumber = Number(iso.slice(8));
  // 운동 수가 가장 많은 부위가 그날의 메인이다. 수가 같으면 모두 메인으로 본다.
  const mainCount = parts[0]?.count;
  const partLabel = parts
    .map(({ part, count }) => `${part} ${count}개${count === mainCount ? "(메인)" : ""}`)
    .join(", ");
  return (
    <Button
      variant={isSelected ? "default" : "ghost"}
      aria-pressed={isSelected}
      aria-label={`${Number(iso.slice(5, 7))}월 ${dayNumber}일${hasRecord ? `, 기록 있음: ${partLabel}` : ""}${totalKg > 0 ? `, 총 ${formatTotal(totalKg)}` : ""}`}
      className={cn(
        "h-auto min-h-14 flex-col justify-start gap-0.5 self-stretch px-0 py-1 font-medium tabular-nums",
        isToday && !isSelected && "ring-1 ring-foreground",
      )}
      onClick={onSelect}
    >
      <span>{dayNumber}</span>
      {parts.map(({ part, count }) => (
        <span
          key={part}
          aria-hidden="true"
          className={cn(
            partFont.className,
            "relative min-w-9 rounded-sm px-0.5 py-0.5 text-xs leading-tight text-white",
            PART_BACKGROUND[part],
          )}
        >
          {/* 폰의 좁은 칸에서 배지가 넓어지지 않게 모서리에 걸쳐 둔다. */}
          {count === mainCount && (
            <CrownIcon className="absolute -top-2 -left-1.5 size-3.5 -rotate-18 fill-amber-300 stroke-amber-950" />
          )}
          {part}
          {count}
        </span>
      ))}
      {/* 폰의 좁은 칸에서도 다섯 자리 합계와 단위가 한 줄에 들어가게 글자를 줄인다. */}
      {totalKg > 0 && (
        <span aria-hidden="true" className="text-[0.5625rem] font-semibold leading-tight tracking-tight whitespace-nowrap sm:text-[0.625rem]">
          {Math.round(totalKg).toLocaleString()}
          <span className="text-[0.5rem] font-medium opacity-70 sm:text-[0.625rem]">kg</span>
        </span>
      )}
    </Button>
  );
}

function DayRecords({
  date,
  editing,
  onEdit,
}: {
  date: string | null;
  editing: string | null;
  onEdit: (id: string | null) => void;
}) {
  const today = useToday();
  const [log, updateLog] = useWorkoutLog();
  const unitOf = useUnitOf();
  const { baseOf } = useMachineBase();

  if (!date) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyDescription>날짜를 누르면 그날 한 운동을 볼 수 있어요.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const workouts = workoutsOn(log, date);
  const totalKg = dayVolumeKg(log, date, baseOf);
  return (
    <section className="flex flex-col gap-3" aria-label="선택한 날의 기록">
      <h3 className="flex items-baseline justify-between gap-2 text-sm font-semibold">
        <span>
          {formatDateLabel(date)}
          {date === today && " · 오늘"}
        </span>
        {totalKg > 0 && <span className="tabular-nums">총 {formatTotal(totalKg)}</span>}
      </h3>
      {workouts.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>기록 없음</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        workouts.map((workout) => (
          <WorkoutCard
            key={workout.id}
            workout={workout}
            unit={unitOf(workout)}
            previous={previousSession(log, workout, workout.date)}
            best={bestSession(log, workout, workout.date, baseOf(workout) ?? 0)}
            baseKg={baseOf(workout) ?? 0}
            editing={editing === workout.id}
            onToggleEdit={() => onEdit(editing === workout.id ? null : workout.id)}
            onDelete={() => {
              updateLog((current) => removeWorkout(current, workout.id));
              onEdit(null);
            }}
            onAddSet={() => updateLog((current) => addSet(current, workout))}
            onChangeSet={(index, patch) => updateLog((current) => setSetValue(current, workout, index, patch))}
            onRemoveSet={(index) => {
              updateLog((current) => removeSet(current, workout, index));
              if (workout.sets.filter(isRecorded).length <= 1) onEdit(null);
            }}
          />
        ))
      )}
    </section>
  );
}

function WorkoutCard({
  workout,
  unit,
  previous,
  best,
  baseKg,
  editing,
  onToggleEdit,
  onDelete,
  onAddSet,
  onChangeSet,
  onRemoveSet,
}: {
  workout: Workout;
  unit: WeightUnit;
  /** 같은 머신을 이 날보다 앞서 한 가장 최근 기록. */
  previous: Workout | undefined;
  /** 같은 머신을 이 날보다 앞서 한 날 중 총 운동량이 가장 컸던 기록. */
  best: Workout | undefined;
  baseKg: number;
  editing: boolean;
  onToggleEdit: () => void;
  onDelete: () => void;
  onAddSet: () => void;
  onChangeSet: (index: number, patch: { weightKg?: number | null; reps?: number | null }) => void;
  onRemoveSet: (index: number) => void;
}) {
  const numbers = setNumbers(workout.sets);
  const rows = workout.sets.map((set, index) => ({ set, index, label: setLabel(numbers[index]) }));
  const previousByRow = matchPreviousSets(workout.sets, previous);
  const totalKg = totalVolumeKg(workout.sets, baseKg);
  // 몸무게를 세트 무게로 쓰는 종목은 횟수만 고치고, 새 세트에는 그날의 몸무게를 채운다.
  const ownWeight = usesBodyWeight(workout.exercise);
  const ownWeightKg = ownWeightKgOf(workout.sets);
  // 고치는 중에는 값을 지워 다시 입력하는 줄도 남겨 둔다.
  const sets = editing ? rows : rows.filter(({ set }) => isRecorded(set));

  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <MachineImage
            brand={workout.brand}
            src={imageOf(workout.exercise, workout.brand, workout.model)?.src}
            clip={imageOf(workout.exercise, workout.brand, workout.model)?.clip}
            alt={isEquipment(workout.brand) ? `${workout.exercise} ${workout.brand}` : undefined}
            className="h-10 w-14 shrink-0 text-[0.625rem] leading-tight"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{workout.exercise}</p>
            <p className="truncate text-xs text-muted-foreground">
              {workout.model ? `${workout.brand} ${workout.model}` : workout.brand} · {workout.part}
            </p>
          </div>
          <Button variant={editing ? "default" : "outline"} size="sm" onClick={onToggleEdit}>
            {editing ? "완료" : "수정"}
          </Button>
          <ConfirmButton size="sm" className="text-destructive" confirmLabel="한 번 더 눌러 삭제" onConfirm={onDelete}>
            삭제
          </ConfirmButton>
        </div>

        <div className="flex flex-col gap-1 rounded-lg bg-muted px-3 py-2">
          <p className="text-xs text-muted-foreground">
            총 운동량 <span className="font-bold text-foreground tabular-nums">{formatVolume(totalKg, unit)}</span>
            {!previous && " · 지난 기록 없음"}
          </p>
          {previous && (
            <VolumeComparison label="이전" date={previous.date} kg={totalVolumeKg(previous.sets, baseKg)} currentKg={totalKg} unit={unit} />
          )}
          {best && (
            <VolumeComparison label="Max" date={best.date} kg={totalVolumeKg(best.sets, baseKg)} currentKg={totalKg} unit={unit} />
          )}
        </div>

        {editing ? (
          <ul className="flex flex-col gap-2">
            {sets.map(({ set, index, label }) => (
              <li key={index} className={cn(
                  "grid items-center gap-2",
                  ownWeight ? "grid-cols-[4rem_1fr_3.5rem]" : "grid-cols-[4rem_1fr_1fr_3.5rem]"
                )}>
                <span className="whitespace-nowrap text-sm font-bold text-muted-foreground">{label}</span>
                {!ownWeight && <NumberField
                  label={`${label} 무게`}
                  value={set.weightKg}
                  suffix={unit}
                  inputMode="decimal"
                  resetKey={unit}
                  toText={(value) => (value === null ? "" : formatWeight(value, unit))}
                  fromText={(text) => {
                    const value = Number(text.trim().replace(",", "."));
                    return text.trim() === "" || Number.isNaN(value) ? null : fromDisplayWeight(value, unit);
                  }}
                  onCommit={(value) => onChangeSet(index, { weightKg: value })}
                />}
                <NumberField
                  label={`${label} 횟수`}
                  value={set.reps}
                  suffix="회"
                  inputMode="numeric"
                  resetKey="reps"
                  toText={(value) => (value === null ? "" : String(value))}
                  fromText={(text) => {
                    const value = Number(text.trim());
                    return text.trim() === "" || Number.isNaN(value) ? null : Math.round(value);
                  }}
                  onCommit={(value) => onChangeSet(index, ownWeight && ownWeightKg !== undefined ? { reps: value, weightKg: ownWeightKg } : { reps: value })}
                />
                <ConfirmButton
                  variant="outline"
                  className="h-10 w-full text-destructive"
                  aria-label={`${label} 삭제`}
                  confirmLabel="삭제"
                  onConfirm={() => onRemoveSet(index)}
                >
                  <MinusIcon />
                </ConfirmButton>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="flex flex-col gap-1.5 tabular-nums">
            {sets.map(({ set, index, label }) => {
              const before = previousByRow[index];
              const diff = !set.warmup && isRecorded(set) ? compareSet(set, before, baseKg) : null;
              return (
                <li key={index} className="grid grid-cols-[4rem_1fr] items-baseline gap-x-2">
                  <span className="whitespace-nowrap font-bold text-muted-foreground">{label}</span>
                  <span className="font-semibold">
                    {isRecorded(set) && `${formatWeight(set.weightKg, unit)}${unit} × ${set.reps}회`}
                  </span>
                  {before && (
                    <span className="col-start-2 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                      <span>
                        이전 {formatWeight(before.weightKg, unit)}
                        {unit} × {before.reps}
                      </span>
                      {diff && <VolumeDiff label="운동량" kg={diff.volumeDiffKg} unit={unit} />}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <Button variant="outline" size="sm" className="self-start" onClick={onAddSet}>
          <PlusIcon data-icon="inline-start" />
          세트 추가
        </Button>
      </CardContent>
    </Card>
  );
}
