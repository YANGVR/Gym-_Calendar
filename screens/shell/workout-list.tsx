import Link from "next/link";

import { MachineImage } from "@/components/machine-image";
import { imageOf, isEquipment } from "@/features/catalog";
import { useUnitOf } from "@/features/weight-unit";
import { totalVolumeKg, workingSets, type Workout } from "@/features/workout-log";
import { cn } from "@/lib/utils";

import { PART_BACKGROUND } from "../part-background";
import { useMachineBase } from "../use-machine-base";
import { formatVolume } from "../volume-diff";

/** 그날 한 운동을 한 순서대로 번호를 붙여 한 줄에 하나씩 보여 준다. 줄을 누르면 그 기록이 열린다. */
export function WorkoutList({
  workouts,
  hrefOf,
  isOpen,
}: {
  workouts: Workout[];
  hrefOf: (workout: Workout) => string;
  isOpen: (workout: Workout) => boolean;
}) {
  const { baseOf } = useMachineBase();
  const unitOf = useUnitOf();

  return (
    <ol className="lg:grid lg:grid-cols-2 lg:gap-x-6">
      {workouts.map((workout, index) => {
        const image = imageOf(workout.exercise, workout.brand, workout.model);
        const open = isOpen(workout);
        return (
          <li key={workout.id} className="border-b">
            <Link
              href={hrefOf(workout)}
              aria-label={`${workout.exercise} ${workout.brand}${workout.model ? ` ${workout.model}` : ""} 기록 열기`}
              aria-current={open ? "true" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                open && "bg-muted"
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white tabular-nums",
                  PART_BACKGROUND[workout.part] ?? "bg-neutral-600"
                )}
              >
                {index + 1}
              </span>
              <MachineImage
                brand={workout.brand}
                src={image?.src}
                clip={image?.clip}
                alt={isEquipment(workout.brand) ? `${workout.exercise} ${workout.brand}` : undefined}
                className="size-11 shrink-0 text-[0.625rem] leading-tight"
              />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm leading-snug font-semibold">{workout.exercise}</span>
                <span className="block truncate text-xs text-muted-foreground">{workout.brand}</span>
              </span>
              <span className="shrink-0 text-right tabular-nums">
                <span className="block text-sm font-semibold">{workingSets(workout).length}세트</span>
                <span className="block text-xs text-muted-foreground">
                  {formatVolume(totalVolumeKg(workout.sets, baseOf(workout) ?? 0), unitOf(workout))}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
