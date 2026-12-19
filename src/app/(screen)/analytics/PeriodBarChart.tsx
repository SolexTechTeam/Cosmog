import type { SaleOrderReport } from "@/types";

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const reportMonth = new Intl.DateTimeFormat("en-AU", { month: "short", year: "numeric", timeZone: "UTC" });
const track = "h-2.5 w-full overflow-hidden rounded-full [appearance:none] [&::-webkit-progress-bar]:bg-transparent";

export default function PeriodBarChart({ chart, metric }: {
  chart: SaleOrderReport["chart"];
  metric: "order_total" | "known_profit";
}) {
  const isProfit = metric === "known_profit";
  const title = isProfit ? "Known gross profit" : "Revenue";
  const periods = chart;
  const scale = Math.max(1, ...periods.map((period) => Math.abs(period[metric] ?? 0)));
  const showsLosses = periods.some((period) => (period[metric] ?? 0) < 0);
  const fill = isProfit
    ? "bg-muted [&::-webkit-progress-value]:bg-foreground/70 [&::-moz-progress-bar]:bg-foreground/70"
    : "bg-orange-50 [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary";

  return (
    <section aria-label={title} className="min-w-0 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <span className="text-xs font-medium text-muted-foreground">AUD</span>
      </div>
      <ol className="space-y-1">
        {periods.map((period) => {
          const date = new Date(period.key);
          date.setUTCMonth(date.getUTCMonth() + 1, 15);
          const value = period[metric];
          const amount = value !== null ? money.format(value) : period.order_count ? "Unknown" : "—";
          return (
            <li key={period.key} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-2 py-2.5 text-sm sm:grid-cols-[6rem_minmax(0,1fr)_6rem]">
              <span className="font-medium">{reportMonth.format(date)}</span>
              <span className={`text-right font-semibold tabular-nums sm:col-start-3 sm:row-start-1 ${value !== null && value < 0 ? "text-red-700" : ""}`}>{amount}</span>
              {value !== null && (
                <span aria-hidden="true" className={`col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 ${showsLosses ? "grid grid-cols-2 gap-px" : "block"}`}>
                  {showsLosses && (
                    <progress dir="rtl" max={scale} value={Math.max(0, -value)} className={`block ${track} bg-red-50 [&::-webkit-progress-value]:bg-red-600 [&::-moz-progress-bar]:bg-red-600`} />
                  )}
                  <progress max={scale} value={Math.max(0, value)} className={`block ${track} ${fill}`} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {isProfit && <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-muted-foreground">Includes deals with complete landed costs.</p>}
    </section>
  );
}
