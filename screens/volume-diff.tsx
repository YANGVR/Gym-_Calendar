import { toDisplayVolume, type WeightUnit } from "@/features/weight-unit";
import { formatDateLabel } from "@/lib/date";
import { cn } from "@/lib/utils";

/** kg로 계산한 운동량을 고른 단위로 보여 준다. 부호는 떼고 크기만 쓴다. */
export function formatVolume(kg: number, unit: WeightUnit) {
  return `${(Math.round(toDisplayVolume(Math.abs(kg), unit) * 10) / 10).toLocaleString()}${unit}`;
}

/** 지난 기록과의 운동량 차이. 늘면 파랑, 줄면 빨강으로 보여 준다. */
export function VolumeDiff({ label, kg, unit }: { label: string; kg: number; unit: WeightUnit }) {
  const sign = kg > 0 ? "+" : kg < 0 ? "−" : "±";
  return (
    <span
      className={cn(
        "font-bold tabular-nums",
        kg > 0 && "text-up",
        kg < 0 && "text-destructive",
        kg === 0 && "text-muted-foreground",
      )}
    >
      {label} {sign}
      {formatVolume(kg, unit)}
    </span>
  );
}

/** 견줄 날의 총 운동량 한 줄과, 지금 운동량이 그보다 얼마나 많고 적은지. */
export function VolumeComparison({
  label,
  date,
  kg,
  currentKg,
  unit,
}: {
  label: string;
  date: string;
  kg: number;
  currentKg: number;
  unit: WeightUnit;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs text-muted-foreground">
      <span>
        {label} {formatDateLabel(date)} {formatVolume(kg, unit)}
      </span>
      {currentKg > 0 && <VolumeDiff label={`${label} 대비`} kg={Math.round((currentKg - kg) * 100) / 100} unit={unit} />}
    </div>
  );
}
