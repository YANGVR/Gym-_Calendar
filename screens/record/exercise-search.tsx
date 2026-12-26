"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { MachineImage } from "@/components/machine-image";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PARTS, searchExercises, type ExerciseHit } from "@/features/catalog";

import type { RecordSelection } from "../record-link";

const PAGE_SIZE = 20;
const ALL = "전체";

export function ExerciseSearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="운동 검색"
        placeholder="브랜드, 머신, 종목 검색"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") onChange("");
          // 폰에서 검색 키를 누르면 자판을 내려 결과를 보여 준다.
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      {value && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="검색어 지우기" onClick={() => onChange("")}>
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}

/** 검색 결과. 이름이 그대로 맞는 것, 그 안에서는 기록이 많은 것부터 보여 준다. */
export function ExerciseSearchResults({
  query,
  selected,
  countOf,
  onSelect,
}: {
  query: string;
  selected: RecordSelection | null;
  countOf: (hit: ExerciseHit) => number;
  onSelect: (selection: RecordSelection) => void;
}) {
  const [pickedPart, setPickedPart] = useState(ALL);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const hits = searchExercises(query)
    .map((hit) => ({ hit, count: countOf(hit) }))
    .sort((a, b) => Number(b.hit.exact) - Number(a.hit.exact) || b.count - a.count);
  if (hits.length === 0) {
    return (
      <p role="status" className="py-6 text-center text-sm text-muted-foreground">
        &ldquo;{query.trim()}&rdquo; 검색 결과가 없어요.
      </p>
    );
  }

  const parts = PARTS.filter((part) => hits.some(({ hit }) => hit.part === part));
  const part = parts.includes(pickedPart) ? pickedPart : ALL;
  const inPart = part === ALL ? hits : hits.filter(({ hit }) => hit.part === part);

  return (
    <section aria-label="검색 결과" className="flex flex-col gap-3">
      {parts.length > 1 && (
        <ToggleGroup
          variant="outline"
          spacing={1}
          className="flex-wrap"
          aria-label="검색 결과 부위"
          value={[part]}
          onValueChange={(value) => {
            if (!value[0]) return;
            setPickedPart(value[0]);
            setLimit(PAGE_SIZE);
          }}
        >
          {[ALL, ...parts].map((name) => (
            <ToggleGroupItem key={name} value={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      <p role="status" className="text-xs text-muted-foreground">
        검색 결과 {inPart.length}개
      </p>
      <ul className="flex flex-col gap-2">
        {inPart.slice(0, limit).map(({ hit, count }) => {
          const { part, exercise, brand, model } = hit;
          return (
            <li key={`${part}|${exercise}|${brand}|${model}`}>
              <button
                type="button"
                aria-pressed={
                  selected?.part === part &&
                  selected.exercise === exercise &&
                  selected.brand === brand &&
                  selected.model === model
                }
                onClick={() => onSelect({ part, exercise, brand, model })}
                className="flex w-full items-center gap-3 rounded-lg border bg-card p-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 hover:bg-muted aria-pressed:bg-muted"
              >
                <MachineImage brand={brand} alt="" src={hit.src} clip={hit.clip} className="aspect-[4/3] w-20 shrink-0" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-semibold break-words">{model || exercise}</span>
                  <span className="text-xs text-muted-foreground">
                    {[brand, model && hit.label, part, hit.category].filter(Boolean).join(" · ")}
                  </span>
                  <span className="text-xs text-muted-foreground">{count ? `기록 ${count}회` : "기록 없음"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {inPart.length > limit && (
        <Button variant="outline" onClick={() => setLimit(limit + PAGE_SIZE)}>
          더 보기 ({inPart.length - limit}개 남음)
        </Button>
      )}
    </section>
  );
}
