"use client";

import { useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PARTS } from "@/features/catalog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { buildChartData, buildTotalChartData, ProgressChart, setColor } from "@/features/progress-chart";
import { formatWeight, toDisplayVolume, useUnitOf } from "@/features/weight-unit";
import { recordedSets, sessionsOf, setLabels, setNumbers, useWorkoutLog, workingSets } from "@/features/workout-log";
import { formatDateLabel } from "@/lib/date";
import { loadKg } from "@/lib/load";
import { useHydrated } from "@/lib/persisted-store";

import { useMachineBase } from "../use-machine-base";

const comboKey = (c: { exercise: string; brand: string; model: string }) => `${c.exercise}|${c.brand}|${c.model}`;

export function ChartScreen() {
  const hydrated = useHydrated();
  const [log] = useWorkoutLog();
  const unitOf = useUnitOf();
  const { baseOf } = useMachineBase();
  const [pickedPart, setPickedPart] = useState<string | null>(null);
  const [pickedBrand, setPickedBrand] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [view, setView] = useState<"sets" | "total">("sets");

  if (!hydrated) return null;

  const combos = [
    ...new Map(
      log
        .filter((workout) => workingSets(workout).length > 0)
        .map((workout) => [
          comboKey(workout),
          { part: workout.part, exercise: workout.exercise, brand: workout.brand, model: workout.model },
        ])
    ).values(),
  ];

  if (combos.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>아직 차트로 볼 기록이 없어요</EmptyTitle>
          <EmptyDescription>기록 화면에서 첫 세트를 남기면 이곳에 최근 운동일이 쌓여요.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  // 부위 → 머신 → 운동 순서로 좁힌다. 각 단계에는 기록이 있는 것만 나오고, 앞 단계를 바꿔 고른 값이 없어지면 첫 번째로 돌아간다.
  const parts = [...new Set(combos.map((c) => c.part))].sort(
    (a, b) => (PARTS as readonly string[]).indexOf(a) - (PARTS as readonly string[]).indexOf(b),
  );
  const part = pickedPart && parts.includes(pickedPart) ? pickedPart : parts[0];
  const inPart = combos.filter((c) => c.part === part);
  const brands = [...new Set(inPart.map((c) => c.brand))];
  const brand = pickedBrand && brands.includes(pickedBrand) ? pickedBrand : brands[0];
  const exercises = inPart.filter((c) => c.brand === brand);
  const combo = exercises.find((c) => comboKey(c) === picked) ?? exercises[0];
  const unit = unitOf(combo);
  const baseKg = baseOf(combo) ?? 0;
  const sessions = sessionsOf(log, combo).map((workout) => ({ ...workout, baseKg }));
  const data = view === "total" ? buildTotalChartData(sessions, unit) : buildChartData(sessions, unit);
  const recent = sessions.slice(-data.dates.length);
  const selectedIndex = Math.min(chosenIndex ?? recent.length - 1, recent.length - 1);
  const session = recent[selectedIndex];
  const sets = recordedSets(session);
  const numbers = setNumbers(sets);
  const labels = setLabels(sets);
  const total = sets.reduce((sum, set) => sum + toDisplayVolume(loadKg(set, baseKg) * set.reps, unit), 0);

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-7">
      <div className="grid gap-2 lg:col-span-2 lg:max-w-3xl lg:grid-cols-3">
        <ChartSelect
          label="부위"
          value={part}
          options={parts.map((name) => ({ value: name, text: name }))}
          onChange={(value) => {
            setPickedPart(value);
            setPickedBrand(null);
            setPicked(null);
            setChosenIndex(null);
          }}
        />
        <ChartSelect
          label="머신"
          value={brand}
          options={brands.map((name) => ({ value: name, text: name }))}
          onChange={(value) => {
            setPickedBrand(value);
            setPicked(null);
            setChosenIndex(null);
          }}
        />
        <ChartSelect
          label="운동"
          value={comboKey(combo)}
          options={exercises.map((c) => ({
            value: comboKey(c),
            text: c.model ? `${c.exercise} · ${c.model}` : c.exercise,
          }))}
          onChange={(value) => {
            setPicked(value);
            setChosenIndex(null);
          }}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-2">
          <ToggleGroup
            variant="outline"
            spacing={1}
            aria-label="차트 종류"
            value={[view]}
            onValueChange={(value) => value[0] && setView(value[0] as "sets" | "total")}
          >
            <ToggleGroupItem value="sets">세트별</ToggleGroupItem>
            <ToggleGroupItem value="total">총 합산</ToggleGroupItem>
          </ToggleGroup>
          <p className="text-xs text-muted-foreground">
            {view === "total" ? "총 운동량" : "세트별 운동량"} ({unit} × 회) · 최근 {data.dates.length}번 운동일
          </p>
          <ProgressChart
            data={data}
            total={view === "total"}
            selectedIndex={selectedIndex}
            onSelect={setChosenIndex}
            formatDate={formatDateLabel}
          />
          {view === "sets" && (
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground" aria-label="세트 색상">
              {data.lines.map((line) => (
                <li key={line.setNumber} className="flex items-center gap-1">
                  <span className="size-2.5 rounded-sm" style={{ background: setColor(line.setNumber) }} />
                  {line.setNumber}세트
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card size="sm">
        <CardContent className="flex flex-col gap-2" aria-live="polite">
          <p>
            <b>{formatDateLabel(session.date)}</b>
            <span className="text-xs text-muted-foreground">
              {" "}
              · 총 {Math.round(total).toLocaleString()} {unit}×회
            </span>
          </p>
          <ul className="flex flex-col gap-1.5 tabular-nums">
            {sets.map((set, index) => (
              <li key={index} className="flex items-center gap-2">
                {/* 워밍업과 드랍은 차트에 선이 없어 색 칸을 비워 둔다. */}
                <span
                  className="size-2.5 rounded-sm"
                  style={{ background: numbers[index] === null ? undefined : setColor(numbers[index]) }}
                />
                <span>{labels[index]}</span>
                <span className="ml-auto text-muted-foreground">
                  {formatWeight(set.weightKg, unit)}
                  {unit} × {set.reps}회
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function ChartSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; text: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <NativeSelect className="w-full" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}
