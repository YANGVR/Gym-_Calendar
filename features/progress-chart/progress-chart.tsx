"use client";

import type { ChartData } from "./chart-data";
import { dotOffsets } from "./dot-layout";

const WIDTH = 340;
const HEIGHT = 220;
/** 점 안에 세트 번호가 들어갈 크기. */
const DOT_RADIUS = 6;
const SELECTED_DOT_RADIUS = 7;
const PLOT = { left: 40, right: 8, top: 10, bottom: 32 };
const SET_COLORS = ["var(--set-1)", "var(--set-2)", "var(--set-3)", "var(--set-4)", "var(--set-5)"];

export function setColor(setNumber: number): string {
  return SET_COLORS[(setNumber - 1) % SET_COLORS.length];
}

type ProgressChartProps = {
  data: ChartData;
  selectedIndex: number;
  onSelect: (index: number) => void;
  formatDate: (iso: string) => string;
};

/** 최근 운동일별 세트 번호 선 차트. 날짜를 누르면 그날이 선택된다. */
export function ProgressChart({ data, selectedIndex, onSelect, formatDate }: ProgressChartProps) {
  const plotWidth = WIDTH - PLOT.left - PLOT.right;
  const plotHeight = HEIGHT - PLOT.top - PLOT.bottom;
  const columnWidth = plotWidth / Math.max(data.dates.length, 1);
  const x = (index: number) => PLOT.left + columnWidth * (index + 0.5);
  const y = (value: number) => PLOT.top + plotHeight - ((value - data.yMin) / (data.yMax - data.yMin)) * plotHeight;

  // 같은 날 값이 비슷한 세트는 번호가 가려지지 않게 좌우로 비켜 놓는다. 선도 같은 위치를 잇는다.
  const shifts = data.dates.map((_, index) => {
    const present = data.lines.filter((line) => line.points[index] !== null);
    const offsets = dotOffsets(
      present.map((line) => y(line.points[index]!)),
      SELECTED_DOT_RADIUS * 2,
    );
    return new Map(present.map((line, i) => [line.setNumber, offsets[i]]));
  });
  const dotX = (setNumber: number, index: number) => x(index) + (shifts[index].get(setNumber) ?? 0);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="최근 운동일별 세트 운동량 선 차트"
      className="block h-auto w-full lg:max-h-[340px]"
    >
      {data.ticks.map((tick) => (
        <g key={tick}>
          <line x1={PLOT.left} x2={WIDTH - PLOT.right} y1={y(tick)} y2={y(tick)} className="stroke-border" />
          <text
            x={PLOT.left - 6}
            y={y(tick) + 4}
            textAnchor="end"
            fontSize="10"
            className="fill-muted-foreground"
          >
            {Math.round(tick)}
          </text>
        </g>
      ))}
      <line
        x1={x(selectedIndex)}
        x2={x(selectedIndex)}
        y1={PLOT.top}
        y2={PLOT.top + plotHeight}
        strokeWidth="1.5"
        className="stroke-border"
      />
      {data.lines.map((line) => {
        const segments: { index: number; value: number }[][] = [[]];
        line.points.forEach((value, index) => {
          if (value === null) segments.push([]);
          else segments[segments.length - 1].push({ index, value });
        });
        return (
          <g key={line.setNumber} data-set={line.setNumber}>
            {segments
              .filter((segment) => segment.length > 1)
              .map((segment) => (
                <polyline
                  key={segment[0].index}
                  points={segment.map((p) => `${dotX(line.setNumber, p.index)},${y(p.value)}`).join(" ")}
                  fill="none"
                  stroke={setColor(line.setNumber)}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
          </g>
        );
      })}
      {data.lines.map((line) =>
        line.points.map((value, index) => {
          if (value === null) return null;
          const radius = index === selectedIndex ? SELECTED_DOT_RADIUS : DOT_RADIUS;
          return (
            <g key={`${line.setNumber}-${index}`} data-dot={line.setNumber}>
              <circle
                cx={dotX(line.setNumber, index)}
                cy={y(value)}
                r={radius}
                fill={setColor(line.setNumber)}
                strokeWidth="1"
                className="stroke-card"
              />
              <text
                x={dotX(line.setNumber, index)}
                y={y(value)}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={radius + 2}
                fontWeight={700}
                fill="#0a0a0a"
              >
                {line.setNumber}
              </text>
            </g>
          );
        }),
      )}
      {data.dates.map((date, index) => (
        <g
          key={date}
          role="button"
          tabIndex={0}
          aria-label={`${formatDate(date)} 선택`}
          aria-pressed={index === selectedIndex}
          className="cursor-pointer outline-none focus-visible:[&>rect]:stroke-ring"
          onClick={() => onSelect(index)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect(index);
            }
          }}
        >
          <rect
            x={x(index) - columnWidth / 2}
            y={PLOT.top}
            width={columnWidth}
            height={plotHeight + PLOT.bottom}
            fill="transparent"
            strokeWidth="2"
            stroke="transparent"
          />
          <text
            x={x(index)}
            y={HEIGHT - 10}
            textAnchor="middle"
            fontSize="11"
            fontWeight={index === selectedIndex ? 700 : 500}
            className={index === selectedIndex ? "fill-foreground" : "fill-muted-foreground"}
          >
            {date.slice(5).replace("-", "/")}
          </text>
        </g>
      ))}
    </svg>
  );
}
