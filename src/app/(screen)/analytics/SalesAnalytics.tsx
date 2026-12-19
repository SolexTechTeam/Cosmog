"use client";

import { useState } from "react";
import Link from "next/link";
import SalesKpis from "@/components/analytics/SalesKpis";
import MetricCard from "@/components/common/MetricCard";
import MetricCardRow from "@/components/common/MetricCardRow";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import ErrorBlock from "@/components/ui/error-block";
import { Input } from "@/components/ui/input";
import { SegmentedToggle } from "@/components/ui/segmented-toggle";
import { Select } from "@/components/ui/select";
import { MetricCardSkeleton } from "@/components/ui/skeleton";
import { queryKeys, useApi, useInvalidate } from "@/hooks/useApi";
import { AetherClient } from "@/lib/aether-client";
import type { SaleOrderReport, SaleOrderReportRow, SaleOrderReportView } from "@/types";
import ClosedSalesOverview from "./ClosedSalesOverview";
import SalesReportChart from "./SalesReportChart";
import PeriodBarChart from "./PeriodBarChart";

const emptyOrders = {
  closed: "No closed deals in this period.",
  open: "No open orders.",
  undated: "No completed orders are missing a close date.",
} as const;

const tabs = { overview: "Overview", closed: "Monthly Report", open: "Open Orders" } as const;
type AnalyticsTab = keyof typeof tabs;
const viewOptions = (Object.keys(tabs) as AnalyticsTab[]).map((value) => ({ value, label: tabs[value] }));
const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", currencyDisplay: "code" });
const dateLabel = new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeZone: "UTC" });

function shiftMonth(month: string, delta: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

// A reporting period runs from the 16th to the 15th and is named by the month it starts in.
function currentPeriodMonth(timeZone: string) {
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date()).split("-").map(Number);
  const startMonth = `${year}-${String(month).padStart(2, "0")}`;
  return day < 16 ? shiftMonth(startMonth, -1) : startMonth;
}

export default function SalesAnalytics() {
  const [view, setView] = useState<AnalyticsTab>("overview");
  const [trendPeriods, setTrendPeriods] = useState("6");
  const [page, setPage] = useState(1);
  const [month, setMonth] = useState("");
  const [showUndated, setShowUndated] = useState(false);
  const [undatedPage, setUndatedPage] = useState(1);
  const [verifyingOrder, setVerifyingOrder] = useState<SaleOrderReportRow | null>(null);
  const invalidate = useInvalidate();

  const closed = view === "closed";
  const reportView = view === "open" ? "open" : "closed";
  const selectedMonth = closed ? month : "";
  const { data, loading, error, refetch } = useApi(
    [...queryKeys.saleOrderReports, reportView, selectedMonth, String(page)],
    () => AetherClient.getSaleOrderReport(reportView, page, selectedMonth || undefined),
    { staleTime: 0 },
  );
  const { data: undated, loading: loadingUndated, error: undatedError, refetch: refetchUndated } = useApi(
    [...queryKeys.saleOrderReports, "undated", "", String(undatedPage)],
    () => AetherClient.getSaleOrderReport("undated", undatedPage),
    { enabled: closed && showUndated, staleTime: 0 },
  );
  const { data: profile } = useApi([...queryKeys.myProfile], () => AetherClient.getMyProfile());
  const viewMonth = selectedMonth || data?.period_start.slice(0, 7) || "";
  const currentMonth = currentPeriodMonth(data?.time_zone ?? "Asia/Singapore");
  function goToMonth(next: string) {
    setMonth(next === currentMonth ? "" : next);
    setPage(1);
  }
  const periodDates = data && view !== "open"
    ? `${dateLabel.format(new Date(data.period_start))} – ${dateLabel.format(new Date(data.period_end))}`
    : null;

  return (
    <div data-analytics-page className="@container/analytics mx-auto flex w-full max-w-[1320px] flex-col gap-6 pb-8">
      <header className="flex flex-col gap-4 border-b border-border pb-4">
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground">Revenue &amp; Profit</h1>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SegmentedToggle
            ariaLabel="Analytics view"
            className="!h-auto max-w-full [&_.ant-segmented-group]:flex-wrap"
            value={view}
            options={viewOptions}
            onValueChange={(next) => { setView(next); setPage(1); }}
          />
          {closed && (
            <div role="group" aria-label="Reporting period" className="flex items-center gap-2">
              <Button size="sm" variant="outline" aria-label="Previous period" disabled={!viewMonth} onClick={() => goToMonth(shiftMonth(viewMonth, -1))}>‹</Button>
              <Input
                type="month"
                aria-label="Reporting period"
                value={viewMonth}
                max={currentMonth}
                onChange={(event) => { if (event.target.value) goToMonth(event.target.value); }}
                className="h-6 w-36 text-sm"
              />
              <Button size="sm" variant="outline" aria-label="Next period" disabled={!viewMonth || viewMonth >= currentMonth} onClick={() => goToMonth(shiftMonth(viewMonth, 1))}>›</Button>
            </div>
          )}
        </div>
      </header>

      <section aria-label={tabs[view]} aria-busy={loading} className="flex min-w-0 flex-col gap-6">
        {loading && (
          <div role="status" className="grid grid-cols-2 gap-3 @3xl/analytics:grid-cols-4">
            <span className="sr-only">Loading report…</span>
            {["Revenue", "Profit", "Closed", "Open"].map((metric) => <MetricCardSkeleton key={metric} />)}
          </div>
        )}
        {error && <ErrorBlock message={error} onRetry={() => { void refetch(); }} />}

        {data && !error && view === "overview" && (
          <>
            <section aria-label="Current reporting period" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-xl font-semibold tracking-tight">Current period</h2>
                <p className="text-sm tabular-nums text-muted-foreground">{periodDates}</p>
              </div>
              <SalesKpis report={data} />
            </section>
            <section aria-labelledby="trends-title" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="trends-title" className="text-xl font-semibold tracking-tight">Sales trends</h2>
                <div className="flex items-center gap-2">
                  <label htmlFor="trend-periods" className="text-sm font-medium text-muted-foreground">Range</label>
                  <Select id="trend-periods" value={trendPeriods} onChange={(event) => setTrendPeriods(event.target.value)} className="min-w-36">
                    <option value="3">Last 3 periods</option>
                    <option value="6">Last 6 periods</option>
                    <option value="12">Last 12 periods</option>
                  </Select>
                </div>
              </div>
              <div className="grid gap-4 @3xl/analytics:grid-cols-2">
                <PeriodBarChart chart={data.chart.slice(-Number(trendPeriods))} metric="order_total" />
                <PeriodBarChart chart={data.chart.slice(-Number(trendPeriods))} metric="known_profit" />
              </div>
            </section>
          </>
        )}

        {data && !error && closed && (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="text-xl font-semibold tracking-tight">{month ? "Period summary" : "Current period summary"}</h2>
              <p className="text-sm tabular-nums text-muted-foreground">{periodDates}</p>
            </div>
            <ClosedSalesOverview report={data} />
            <details
              className="rounded-lg border border-border bg-card"
              open={showUndated}
              onToggle={(event) => setShowUndated(event.currentTarget.open)}
            >
              <summary className="cursor-pointer px-4 py-3 text-sm font-medium sm:px-5">Orders missing a close date</summary>
              {showUndated && <div className="space-y-3 border-t border-gray-200 p-4">
                <p className="text-sm text-gray-600">These completed orders have no recorded close date, so they are counted in the period of their order date. Verify a close date to move one to the period it was actually completed.</p>
                {loadingUndated && <p role="status" className="text-sm text-gray-600">Loading orders…</p>}
                {undatedError && <ErrorBlock message={undatedError} onRetry={() => { void refetchUndated(); }} />}
                {undated && !undatedError && (
                  <OrdersList data={undated} view="undated" page={undatedPage} setPage={setUndatedPage} onVerify={profile?.role === "admin" ? setVerifyingOrder : undefined} />
                )}
              </div>}
            </details>
            <section aria-label="Closed orders" className="overflow-hidden rounded-lg border border-border bg-card">
              <h2 className="px-4 py-3 text-lg font-semibold sm:px-5">Closed orders</h2>
              <div className="border-t border-gray-200 p-3 sm:p-4">
                <OrdersList data={data} view="closed" page={page} setPage={setPage} />
              </div>
            </section>
          </>
        )}

        {data && !error && view === "open" && (
          <>
            <MetricCardRow className="grid gap-4 @md/analytics:grid-cols-2">
              <MetricCard label="Open order value" value={aud.format(data.order_total)} valueClassName="!font-sans" />
              <MetricCard label="Open orders" value={data.order_count} valueClassName="!font-sans" />
            </MetricCardRow>
            <SalesReportChart view="open" report={data} />
            <OrdersList data={data} view="open" page={page} setPage={setPage} />
          </>
        )}
      </section>

      {verifyingOrder && (
        <VerifyCloseDateDialog
          order={verifyingOrder}
          onClose={() => setVerifyingOrder(null)}
          onSaved={() => {
            setVerifyingOrder(null);
            if (undatedPage > 1 && undated?.orders.length === 1) setUndatedPage(undatedPage - 1);
            void invalidate([...queryKeys.saleOrderReports]);
          }}
        />
      )}
    </div>
  );
}

function OrdersList({ data, view, page, setPage, onVerify }: {
  data: SaleOrderReport;
  view: SaleOrderReportView;
  page: number;
  setPage: (page: number) => void;
  onVerify?: (order: SaleOrderReportRow) => void;
}) {
  const closed = view === "closed";
  const canVerify = view === "undated" && Boolean(onVerify);
  const pageCount = Math.max(1, Math.ceil(data.order_count / data.page_size));
  const closeDateLabel = new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeZone: data.time_zone });
  return (
    <div className="space-y-3">
      {data.orders.length > 0 ? (
        <div className={`overflow-x-auto rounded-lg ${closed ? "bg-gray-50" : "border border-gray-200 bg-white"}`}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Order</th>
                <th scope="col" className={`px-4 py-2.5 font-medium ${closed ? "hidden lg:table-cell" : ""}`}>Customer</th>
                <th scope="col" className={`whitespace-nowrap px-4 py-2.5 font-medium ${closed ? "hidden sm:table-cell" : ""}`}>{closed ? "Close date" : "Order date"}</th>
                {closed ? <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">Assigned owner</th> : <>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                </>}
                <th scope="col" className="whitespace-nowrap px-2 py-2.5 text-right font-medium sm:px-4">Total (AUD)</th>
                {closed && <th scope="col" className="whitespace-nowrap px-2 py-2.5 text-right font-medium sm:px-4">Profit</th>}
                {canVerify && <th scope="col" className="px-4 py-3 font-medium">Close date</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <th scope="row" className="whitespace-nowrap px-4 py-3 font-medium">
                    <Link href={`/orders/sales/${order.id}`} className="text-orange-800 hover:underline">{order.so_number}</Link>
                  </th>
                  <td className={`px-4 py-2.5 ${closed ? "hidden lg:table-cell" : ""}`}>{order.customer_name}</td>
                  <td className={`whitespace-nowrap px-4 py-2.5 tabular-nums ${closed ? "hidden sm:table-cell" : ""}`}>
                    {closed && order.closed_at
                      ? closeDateLabel.format(new Date(order.closed_at))
                      : dateLabel.format(new Date(order.order_date))}
                  </td>
                  {closed ? <td className="hidden px-4 py-2.5 md:table-cell">{order.owner_name}</td> : <>
                    <td className="whitespace-nowrap px-4 py-3"><StatusBadge status={order.status} /></td>
                  </>}
                  <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums sm:px-4">{order.order_total.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  {closed && <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums sm:px-4">{order.known_profit == null ? "—" : aud.format(order.known_profit)}</td>}
                  {canVerify && (
                    <td className="whitespace-nowrap px-4 py-3">
                      <Button size="sm" variant="outline" onClick={() => onVerify?.(order)}>Verify date</Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-white px-5 py-8 text-center text-sm text-muted-foreground">
          {page === 1 ? emptyOrders[view] : "No orders on this page."}
        </div>
      )}

      {(page > 1 || pageCount > 1) && (
        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span className="text-sm text-muted-foreground">Page {page} of {Math.max(page, pageCount)}</span>
          <Button variant="outline" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </div>
  );

}

function VerifyCloseDateDialog({ order, onClose, onSaved }: {
  order: SaleOrderReportRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [closeDate, setCloseDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function saveDate() {
    setError("");
    setSaving(true);
    try {
      await AetherClient.verifySaleOrderCloseDate(order.id, closeDate);
      onSaved();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not verify the close date.");
      setSaving(false);
    }
  }

  return (
    <Dialog
      title="Verify close date"
      description={`Use the date when ${order.so_number} was completed. Check the fulfilment records before saving.`}
      onClose={onClose}
      loading={saving}
      width={456}
      compact
    >
      <form onSubmit={(event) => { event.preventDefault(); if (!saving && closeDate) void saveDate(); }} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="verified-close-date" className="text-sm font-medium">Close date</label>
          <Input id="verified-close-date" type="date" min={order.order_date} required value={closeDate} onChange={(event) => setCloseDate(event.target.value)} disabled={saving} />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button htmlType="submit" loading={saving} disabled={!closeDate}>Save date</Button>
        </div>
      </form>
    </Dialog>
  );
}
