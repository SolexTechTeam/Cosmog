import type { SaleOrderProductMetric } from "@/types";

const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 2 });
const fills = [
  "[&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary",
  "[&::-webkit-progress-value]:bg-slate-700 [&::-moz-progress-bar]:bg-slate-700",
  "[&::-webkit-progress-value]:bg-slate-600 [&::-moz-progress-bar]:bg-slate-600",
  "[&::-webkit-progress-value]:bg-slate-500 [&::-moz-progress-bar]:bg-slate-500",
  "[&::-webkit-progress-value]:bg-slate-400 [&::-moz-progress-bar]:bg-slate-400",
];
const track = "block h-2 w-full overflow-hidden rounded-sm bg-gray-100 [appearance:none] [&::-webkit-progress-bar]:bg-transparent";

function RankingBar({ value, maximum, rank, showLosses }: { value: number; maximum: number; rank: number; showLosses: boolean }) {
  const fill = fills[Math.min(rank, fills.length - 1)];
  if (!showLosses) return <progress aria-hidden="true" className={`${track} ${fill}`} max={maximum} value={value} />;

  return (
    <span aria-hidden="true" className="grid grid-cols-2 gap-px">
      <progress dir="rtl" className={`${track} [&::-webkit-progress-value]:bg-red-600 [&::-moz-progress-bar]:bg-red-600`} max={maximum} value={Math.max(0, -value)} />
      <progress className={`${track} ${fill}`} max={maximum} value={Math.max(0, value)} />
    </span>
  );
}

export default function ProductRanking({ products, metric }: {
  products: SaleOrderProductMetric[];
  metric: "revenue" | "known_profit";
}) {
  const profit = metric === "known_profit";
  const title = profit ? "Top 5 items by profit" : "Top 5 items by revenue";
  const rows = products.map((product) => ({ ...product, value: product[metric] ?? 0 }));
  const maximum = Math.max(1, ...rows.map(({ value }) => Math.abs(value)));
  const showLosses = rows.some(({ value }) => value < 0);

  return (
    <section aria-label={title} className="min-w-0 rounded-lg border border-gray-200 bg-white px-4 py-4">
      <h2 className="text-base font-semibold leading-tight">{title}</h2>
      {rows.length > 0 ? (
        <ol className="mt-3 space-y-2">
          {rows.map(({ product_id, product_name, category, value }, rank) => (
            <li key={product_id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-xs @sm/report:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]">
              <span title={category ? `${product_name} · ${category}` : product_name} className="min-w-0 break-words font-medium">{product_name}</span>
              <span className="col-span-2 row-start-2 @sm/report:col-span-1 @sm/report:row-start-1 @sm/report:col-start-2">
                <RankingBar value={value} maximum={maximum} rank={rank} showLosses={showLosses} />
              </span>
              <span className="text-right font-semibold tabular-nums">{aud.format(value)}</span>
            </li>
          ))}
        </ol>
      ) : <p className="mt-2 text-sm text-gray-600">
        {profit ? "No items with known profit in this period." : "No items sold in this period."}
      </p>}
      <p className="mt-3 text-xs text-gray-600">
        {profit ? "Excludes shipping and orders with missing landed costs." : "Excludes shipping."}
      </p>
    </section>
  );
}
