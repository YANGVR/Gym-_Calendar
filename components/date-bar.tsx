"use client";

import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDateWithEnglishWeekday } from "@/lib/date";

/** 기록할 날짜를 고르는 막대. 날짜를 먼저 정하고 그 날의 운동을 추가한다. */
export function DateBar({
  date,
  today,
  onChange,
}: {
  date: string;
  today: string;
  onChange: (date: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {/* 날짜 입력칸은 요일을 보여 줄 수 없어서, 보이는 글자 위에 투명하게 겹쳐 달력을 연다. */}
      <div className="relative flex h-9 flex-1 items-center justify-between gap-2 rounded-md border border-input px-2.5 text-base font-semibold shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 md:text-sm dark:bg-input/30">
        <span aria-hidden>{formatDateWithEnglishWeekday(date)}</span>
        <CalendarIcon aria-hidden className="size-4 text-muted-foreground" />
        <input
          type="date"
          aria-label="기록 날짜"
          max={today}
          value={date}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          onClick={(event) => {
            try {
              event.currentTarget.showPicker();
            } catch {
              // showPicker를 지원하지 않는 브라우저는 입력칸의 기본 동작을 따른다.
            }
          }}
          onChange={(event) => event.target.value && onChange(event.target.value)}
        />
      </div>
      {date !== today && (
        <Button variant="outline" onClick={() => onChange(today)}>
          Today
        </Button>
      )}
    </div>
  );
}
