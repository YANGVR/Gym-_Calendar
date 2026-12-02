"use client";

import type { ChartData } from "./chart-data";
import { stackDots } from "./stack";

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
  /** 총 운동량 선 하나를 그릴 때 켠다. 점 안의 세트 번호 대신 점 위에 합계를 적는다. */
  total?: boolean;
};

/** 최근 운동일별 세트 번호 선 차트. 날짜를 누르면 그날이 선택된다. */
export function ProgressChart({ data, selectedIndex, onSelect, formatDate, total = false }: ProgressChartProps) {
  const plotWidth = WIDTH - PLOT.left - PLOT.right;
  const plotHeight = HEIGHT - PLOT.top - PLOT.bottom;
  const columnWidth = plotWidth / Math.max(data.dates.length, 1);
  const x = (index: number) => PLOT.left + columnWidth * (index + 0.5);
  const y = (value: number) => PLOT.top + plotHeight - ((value - data.yMin) / (data.yMax - data.yMin)) * plotHeight;

  // 같은 날의 점은 한 세로줄에 두되, 번호가 가리지 않게 겹치는 점은 위아래로 조금씩 벌린다. 선도 벌린 위치를 잇는다.
  const columns = data.dates.map((_, index) => {
    const radius = index === selectedIndex ? SELECTED_DOT_RADIUS : DOT_RADIUS;
    const dots = data.lines.flatMap((line) => {
      const value = line.points[index];
      return value === null ? [] : [{ setNumber: line.setNumber, trueY: y(value) }];
    });
    const placed = stackDots(
      dots.map((dot) => dot.trueY),
      radius * 1.5,
      PLOT.top,
      PLOT.top + plotHeight,
    );
    return dots.map((dot, i) => ({
      ...dot,
      cy: placed[i],
      radius,
      moved: Math.abs(placed[i] - dot.trueY) > 0.5,
    }));
  });
  const dotY = (setNumber: number, index: number) => columns[index].find((dot) => dot.setNumber === setNumber)!.cy;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={total ? "최근 운동일별 총 운동량 선 차트" : "최근 운동일별 세트 운동량 선 차트"}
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
                  points={segment.map((p) => `${x(p.index)},${dotY(line.setNumber, p.index)}`).join(" ")}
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
      {/* 아래 점부터 그려서 위에 쌓인 점이 앞에 오게 한다. 자리를 옮긴 점은 약간 투명하게 보여 준다. */}
      {columns.map((dots, index) =>
        [...dots]
          .sort((a, b) => b.cy - a.cy)
          .map((dot) => (
            <g key={`${index}-${dot.setNumber}`} data-dot={dot.setNumber}>
              <circle
                cx={x(index)}
                cy={dot.cy}
                r={dot.radius}
                fill={setColor(dot.setNumber)}
                fillOpacity={dot.moved ? 0.85 : 1}
                strokeWidth="1"
                className="stroke-card"
              />
              {total ? (
                <text
                  x={x(index)}
                  y={dot.cy - dot.radius - 4}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={700}
                  className="fill-foreground"
                >
                  {Math.round(data.lines[0].points[index]!).toLocaleString()}
                </text>
              ) : (
                <text
                  x={x(index)}
                  y={dot.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={dot.radius + 2}
                  fontWeight={700}
                  fill="#0a0a0a"
                >
                  {dot.setNumber}
                </text>
              )}
            </g>
          )),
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
