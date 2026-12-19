"use client";

import { useEffect, useRef, type ReactNode } from "react";

const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const tones = {
  orange: { fill: "#f97316", swatch: "bg-primary" },
  charcoal: { fill: "#374151", swatch: "bg-gray-700" },
  gray: { fill: "#9ca3af", swatch: "bg-gray-400" },
  ink: { fill: "#111827", swatch: "bg-foreground" },
  midGray: { fill: "#6b7280", swatch: "bg-muted-foreground" },
  silver: { fill: "#d1d5db", swatch: "bg-gray-300" },
};
export interface PieSlice {
  label: string;
  value: number;
  tone: keyof typeof tones;
}

export default function RevenuePie({ slices, title, empty, children, compact = false }: {
  slices: PieSlice[];
  title: string;
  empty: string;
  children?: ReactNode;
  compact?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const canDraw = total > 0 && slices.every((slice) => slice.value >= 0);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !canDraw) return;
    context.clearRect(0, 0, 256, 256);
    let start = 0;
    for (const { value, tone } of slices) {
      if (value === 0) continue;
      const end = start + 2 * Math.PI * value / total;
      context.beginPath();
      context.moveTo(128, 128);
      context.arc(128, 128, 125, start, end);
      context.closePath();
      context.fillStyle = tones[tone].fill;
      context.fill();
      if (value < total) {
        context.strokeStyle = "#ffffff";
        context.lineWidth = 3;
        context.stroke();
      }
      start = end;
    }
  }, [canDraw, slices, total]);

  return (
    <section className={`min-w-0 rounded-lg border border-gray-200 bg-white p-4 ${compact ? "py-5" : "sm:p-5"}`} aria-label={title}>
      <h2 className={compact ? "text-base font-semibold leading-tight" : "text-lg font-semibold leading-tight"}>{title}</h2>
      {slices.length > 0 && <div className={compact ? "mt-4 flex flex-wrap items-center gap-3 sm:gap-5" : "mt-4 flex items-center gap-4 sm:gap-6"}>
        {canDraw && <canvas ref={canvas} width={256} height={256} aria-hidden="true" className={compact ? "size-20 shrink-0 sm:size-28" : "size-20 shrink-0 sm:size-32 xl:size-36"} />}
        <ul className="min-w-0 flex-1 space-y-2">
          {slices.map((slice, index) => (
            <li key={index} className="flex items-start gap-2 text-sm">
              <span aria-hidden="true" className={`mt-1 size-2 shrink-0 rounded-full ${tones[slice.tone].swatch}`} />
              <div className={compact ? "flex min-w-0 flex-1 items-baseline justify-between gap-2" : "min-w-0"}>
                <p className="break-words font-medium">{slice.label}</p>
                <p className="shrink-0 tabular-nums text-muted-foreground">
                  {(!compact || !canDraw) && aud.format(slice.value)}
                  {canDraw && <>{compact ? "" : " · "}{(slice.value / total * 100).toFixed(1)}%</>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>}
      {!canDraw && <p className="mt-3 text-sm text-gray-600">{empty}</p>}
      {children}
    </section>
  );
}
