import type { SaleOrderReport, SaleOrderReportView } from "@/types";

const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", currencyDisplay: "code" });
const ageLabels: Record<string, string> = { recent: "Up to 30 days", middle: "31–90 days", older: "Over 90 days" };

export default function SalesReportChart({ view, report }: {
  view: Exclude<SaleOrderReportView, "closed">;
  report: SaleOrderReport;
}) {
  if (!report.chart?.length) return null;

  const title = view === "open" ? "Open order value by payment status" : "Undated deal value by order age";
  const maximum = Math.max(1, ...report.chart.map((bar) => bar.order_total));

  return (
    <figure className="rounded-xl border border-border bg-card px-4 py-5 sm:px-5">
      <figcaption className="mb-3">
        <h2 className="font-semibold">{title}</h2>
        {view === "undated" && <p className="mt-0.5 text-sm text-muted-foreground">Age is based on the original order date.</p>}
      </figcaption>
      <ul className="space-y-1">
        {report.chart.map((bar) => (
          <li key={bar.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-md px-2 py-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_8rem]">
            <span className="font-medium capitalize">{view === "open" ? bar.key.replaceAll("_", " ") : ageLabels[bar.key]}</span>
            <span className="justify-self-end whitespace-nowrap tabular-nums sm:col-start-3 sm:row-start-1">{aud.format(bar.order_total)}</span>
            <progress
              aria-hidden="true"
              className="col-span-2 h-2.5 w-full overflow-hidden rounded-full bg-orange-50 [appearance:none] [&::-webkit-progress-bar]:bg-orange-50 [&::-webkit-progress-value]:bg-orange-400 [&::-moz-progress-bar]:bg-orange-400 sm:col-span-1 sm:col-start-2 sm:row-start-1"
              max={maximum}
              value={bar.order_total}
            />
          </li>
        ))}
      </ul>
    </figure>
  );
}
