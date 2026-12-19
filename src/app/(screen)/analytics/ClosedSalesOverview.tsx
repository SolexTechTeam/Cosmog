"use client";

import RevenuePie, { type PieSlice } from "@/components/analytics/RevenuePie";
import Top5AndRevOwnerGroup from "@/components/analytics/Top5AndRevOwnerGroup";
import SalesKpis from "@/components/analytics/SalesKpis";
import type { SaleOrderReport } from "@/types";
import MonthlyActivity from "./MonthlyActivity";

export default function ClosedSalesOverview({ report }: { report: SaleOrderReport }) {
  const { metrics, owners } = report;
  const itemSlices: PieSlice[] = metrics.known_item_cost === null || metrics.known_profit === null ? [] : [
    { label: "Landed item cost", value: metrics.known_item_cost, tone: "gray" },
    { label: "Known profit", value: metrics.known_profit, tone: "orange" },
  ];
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <RevenuePie
          title="Item revenue"
          slices={itemSlices}
          empty={metrics.known_profit !== null && metrics.known_profit < 0 ? "Item sales show a loss for this period." : "No item revenue with complete costs in this period."}
        />
        <SalesKpis report={report} compact />
      </div>

      <Top5AndRevOwnerGroup
        owners={owners}
        revenue={report.top_products_by_revenue ?? []}
        profit={report.top_products_by_profit ?? []}
      />

      <MonthlyActivity month={report.period_start.slice(0, 7)} />
    </>
  );
}
