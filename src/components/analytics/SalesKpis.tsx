"use client";

import MetricCardRow from "@/components/common/MetricCardRow";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys, useApi } from "@/hooks/useApi";
import { AetherClient } from "@/lib/aether-client";
import { cn } from "@/lib/utils";
import type { SaleOrderReport } from "@/types";

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const count = new Intl.NumberFormat("en-AU");

export default function SalesKpis({ report, compact = false }: { report: SaleOrderReport; compact?: boolean }) {
  const { data: open, error: openError, loading: openLoading } = useApi(
    [...queryKeys.saleOrderReports, "open", "", "1"],
    () => AetherClient.getSaleOrderReport("open", 1),
  );
  const { metrics } = report;
  const cards = [
    { label: "Revenue (AUD)", value: money.format(report.order_total), highlighted: true },
    {
      label: "Known profit (AUD)",
      value: metrics.known_profit == null ? "—" : money.format(metrics.known_profit),
      note: metrics.pending_cost_orders > 0
        ? `${count.format(metrics.pending_cost_orders)} ${metrics.pending_cost_orders === 1 ? "order has" : "orders have"} missing costs`
        : undefined,
    },
    { label: "Closed orders", value: count.format(report.order_count) },
    {
      label: "Open orders",
      value: open ? count.format(open.order_count) : openError ? "Unavailable" : "—",
      loading: openLoading,
      note: "All periods",
    },
  ];

  return (
    <section aria-label="Sales totals" className="@container/kpis min-w-0">
      <MetricCardRow className={cn("grid h-full auto-rows-fr grid-cols-2 gap-3 @max-[15rem]/kpis:grid-cols-1", !compact && "@min-[42rem]/kpis:grid-cols-4")}>
        {cards.map(({ label, value, highlighted, loading, note }) => (
          <Card
            key={label}
            className={cn("min-w-0 !rounded-lg !border-border", highlighted && "!bg-secondary")}
            bodyClassName="!p-3 sm:!p-4"
          >
            <dl className="flex flex-col gap-1">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground @min-[15rem]/kpis:@max-[24rem]/kpis:min-h-8">{label}</dt>
              <dd className="break-words text-xl font-semibold leading-7 tabular-nums" aria-busy={loading}>
                {loading ? <Skeleton className="my-1 h-5 w-12" /> : value}
              </dd>
              {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
            </dl>
          </Card>
        ))}
      </MetricCardRow>
    </section>
  );
}
