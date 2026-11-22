"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shiftDate } from "@/lib/date";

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
      <Button variant="outline" size="icon" aria-label="전날" onClick={() => onChange(shiftDate(date, -1))}>
        <ChevronLeftIcon />
      </Button>
      <Input
        type="date"
        aria-label="기록 날짜"
        max={today}
        value={date}
        className="h-9 flex-1 font-semibold"
        onChange={(event) => event.target.value && onChange(event.target.value)}
      />
      <Button
        variant="outline"
        size="icon"
        aria-label="다음날"
        disabled={date >= today}
        onClick={() => onChange(shiftDate(date, 1))}
      >
        <ChevronRightIcon />
      </Button>
      {date !== today && (
        <Button variant="outline" onClick={() => onChange(today)}>
          오늘로
        </Button>
      )}
    </div>
  );
}
