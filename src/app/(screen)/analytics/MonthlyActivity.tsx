import Link from "next/link";
import ErrorBlock from "@/components/ui/error-block";
import { MetricCardSkeleton } from "@/components/ui/skeleton";
import { queryKeys, useApi } from "@/hooks/useApi";
import { AetherClient } from "@/lib/aether-client";

const count = new Intl.NumberFormat("en-AU", { maximumFractionDigits: 1 });
const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const percentage = new Intl.NumberFormat("en-AU", { style: "percent", maximumFractionDigits: 1 });

export default function MonthlyActivity({ month }: { month: string }) {
  const { data, loading, error, refetch } = useApi(
    [...queryKeys.saleOrderReports, "activity", month],
    () => AetherClient.getSaleOrderActivity(month),
  );
  const cards = data ? [
    {
      title: "Order close rate",
      headline: data.orders_opened > 0 ? percentage.format(data.opened_orders_closed / data.orders_opened) : "—",
      details: [
        ["Opened this period", count.format(data.orders_opened)],
        ["Opened and closed this period", count.format(data.opened_orders_closed)],
      ],
    },
    {
      title: "Purchase orders",
      headline: money.format(data.purchase_order_value),
      details: [
        ["POs placed", count.format(data.purchase_orders_placed)],
        ["POs received", count.format(data.purchase_orders_received)],
      ],
    },
    {
      title: "Warehouse throughput",
      headline: `${count.format(data.units_received + data.units_shipped)} units`,
      details: [
        ["Units received", count.format(data.units_received)],
        ["Units shipped", count.format(data.units_shipped)],
      ],
    },
    {
      title: "Average sale value",
      headline: data.average_sale == null ? "—" : money.format(data.average_sale),
      details: [
        ["Average units per closed order", data.average_order_size == null ? "—" : count.format(data.average_order_size)],
      ],
    },
  ] : [];

  return (
    <section aria-labelledby="activity-title" aria-busy={loading} className="@container/activity flex flex-col gap-4">
      <h2 id="activity-title" className="border-b border-border pb-3 text-2xl font-semibold tracking-tight sm:text-3xl">Monthly activity</h2>
      {loading && <div role="status" className="grid gap-3 @md/activity:grid-cols-2 @4xl/activity:grid-cols-4">
        <span className="sr-only">Loading monthly activity…</span>
        {["Close rate", "Purchase orders", "Throughput", "Average sale"].map((label) => <MetricCardSkeleton key={label} />)}
      </div>}
      {error && <ErrorBlock message={error} onRetry={() => { void refetch(); }} />}
      {data && !error && (
        <div className="grid gap-4 @md/activity:grid-cols-2 @4xl/activity:grid-cols-4">
          {cards.map(({ title, headline, details }) => (
            <section key={title} aria-label={title} className="min-w-0 rounded-lg border border-border bg-card px-4 py-3">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xl font-semibold tabular-nums">{headline}</p>
              <dl className="mt-2 flex flex-col gap-1 border-t border-border pt-2 text-xs">
                {details.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-2">
                    <dt className="text-gray-600">{label}</dt>
                    <dd className="shrink-0 font-medium tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      )}
      {data && !error && (
        <section aria-labelledby="top-customers-title" className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
            <h3 id="top-customers-title" className="text-lg font-semibold">Top spending customers</h3>
            <p className="text-xs text-muted-foreground">Recorded payments on deals closed this period</p>
          </div>
          {data.top_customers?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-y border-border bg-muted text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-2 text-left font-medium">Customer</th>
                    <th scope="col" className="hidden px-4 py-2 text-right font-medium @md/activity:table-cell">Orders with payments</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-2 text-right font-medium">Paid (AUD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.top_customers.map((customer) => (
                    <tr key={customer.customer_id}>
                      <th scope="row" className="px-4 py-3 text-left font-medium">
                        <Link href={`/customers/${customer.customer_id}`} className="text-foreground underline-offset-4 hover:underline">{customer.name}</Link>
                      </th>
                      <td className="hidden px-4 py-3 text-right tabular-nums @md/activity:table-cell">{count.format(customer.orders)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{money.format(customer.amount_paid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="px-4 pb-4 text-sm text-muted-foreground">No payments recorded for deals closed this period.</p>}
          {data.orders_without_recorded_payment > 0 && (
            <p className="border-t border-border bg-muted px-4 py-2.5 text-xs text-muted-foreground">
              {count.format(data.orders_without_recorded_payment)} {data.orders_without_recorded_payment === 1
                ? "closed order has no recorded payment amount."
                : "closed orders have no recorded payment amount."}
            </p>
          )}
        </section>
      )}
    </section>
  );
}
