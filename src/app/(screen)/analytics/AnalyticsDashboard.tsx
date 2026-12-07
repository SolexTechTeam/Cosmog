"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
import { useApi, queryKeys } from "@/hooks/useApi";
import { AetherClient } from "@/lib/aether-client";
import type { AnalyticsOrder, OrderAnalyticsResponse } from "@/types";

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const monthName = new Intl.DateTimeFormat("en-SG", { month: "long", year: "numeric", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en-SG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function monthKey(date: Date) {
  const period = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + (date.getUTCDate() >= 16 ? 1 : 0), 1));
  return `${period.getUTCFullYear()}-${String(period.getUTCMonth() + 1).padStart(2, "0")}`;
}

function dateKey(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

function sum(orders: AnalyticsOrder[]) {
  return orders.reduce((totals, order) => ({
    count: totals.count + 1,
    revenue: totals.revenue + order.revenue,
    profit: totals.profit + (order.profit ?? 0),
    missingProfit: totals.missingProfit + (order.profit === null ? 1 : 0),
  }), { count: 0, revenue: 0, profit: 0, missingProfit: 0 });
}

function Profit({ value }: { value: number | null }) {
  if (value === null) return <span className="text-muted-foreground">Cost pending</span>;
  return <span className={value < 0 ? "text-destructive" : "text-foreground"}>{money.format(value)}</span>;
}

export default function AnalyticsDashboard() {
  const [selectedMonth, setSelectedMonth] = useState(() => monthKey(new Date()));
  const [expandedOwner, setExpandedOwner] = useState<string | null>(null);
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [year, month] = selectedMonth.split("-").map(Number);
  const rangeStart = dateKey(year, month - 13, 16);
  const rangeEnd = dateKey(year, month - 1, 16);
  const periodStart = dateKey(year, month - 2, 16);
  const periodEnd = dateKey(year, month - 1, 16);

  const { data, loading, error, refetch } = useApi<OrderAnalyticsResponse>(
    [...queryKeys.orderAnalytics, rangeStart, rangeEnd],
    () => AetherClient.getOrderAnalytics(rangeStart, rangeEnd),
  );

  const orders = useMemo(() => data?.orders ?? [], [data]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - index, 1));
    const key = date.toISOString().slice(0, 7);
    const start = dateKey(date.getUTCFullYear(), date.getUTCMonth() - 1, 16);
    const end = dateKey(date.getUTCFullYear(), date.getUTCMonth(), 16);
    const matching = orders.filter((order) => order.closed_date >= start && order.closed_date < end);
    return { key, label: monthName.format(date), start, end, orders: matching, ...sum(matching) };
  }), [orders, year, month]);
  const currentMonth = months[0];
  const staffOrders = useMemo(() => orders.filter((order) => order.closed_date >= periodStart && order.closed_date < periodEnd), [orders, periodStart, periodEnd]);
  const staff = useMemo(() => {
    const groups = new Map<string, { name: string; orders: AnalyticsOrder[] }>();
    for (const order of staffOrders) {
      const key = order.creator_id ?? "unassigned";
      const group = groups.get(key) ?? { name: order.creator_name, orders: [] };
      group.orders.push(order);
      groups.set(key, group);
    }
    return [...groups].map(([id, group]) => ({ id, ...group, ...sum(group.orders) }))
      .sort((a, b) => b.profit - a.profit || a.name.localeCompare(b.name));
  }, [staffOrders]);

  const missingProfit = orders.filter((order) => order.profit === null).length;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">Revenue & Profit</h1><p className="mt-1 text-sm text-muted-foreground">Shipped and completed sale orders, grouped by close-out date.</p></div>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
          Report month
          <input aria-label="Report month" type="month" value={selectedMonth} max={monthKey(new Date())} onChange={(event) => { if (event.target.value) setSelectedMonth(event.target.value); }}
            className="h-9 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
        </label>
      </header>

      <p className="text-xs leading-relaxed text-muted-foreground">Each report month runs from the 16th through the 15th. Revenue is the full sale order total, including shipping. Profit is item revenue less recorded inventory or linked purchase costs; it excludes shipping. Orders count on their shipped date.</p>
      {!loading && !error && missingProfit > 0 && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">{missingProfit} {missingProfit === 1 ? "order has" : "orders have"} incomplete cost data. Profit totals include only orders with complete costs; open the itemized report to find them.</p>}

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        <span>Could not load analytics: {error}</span>
        <button type="button" onClick={() => void refetch()} className="inline-flex items-center gap-2 font-semibold underline underline-offset-2"><RefreshCw size={14} /> Retry</button>
      </div>}

      <section aria-labelledby="monthly-heading" className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 id="monthly-heading" className="font-heading text-lg font-semibold">Monthly report</h2>
            <p className="mt-1 text-xs text-muted-foreground">16th–15th cycles · latest 12 months · select a month to see its orders</p>
          </div>
          {!loading && !error && <p className="text-sm font-medium tabular-nums">{currentMonth.count} orders · {money.format(currentMonth.revenue)} revenue · <Profit value={currentMonth.profit} /> {currentMonth.missingProfit ? "known profit" : "profit"} this month</p>}
        </div>
        {loading ? <div className="space-y-3 p-5" aria-label="Loading monthly report">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-8 animate-pulse rounded bg-muted" />)}</div> : !error && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-muted/70 text-xs text-muted-foreground"><tr>
                <th scope="col" className="px-5 py-3 text-left font-medium">Period ending</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Orders</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Revenue</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Known profit</th>
              </tr></thead>
              <tbody className="divide-y divide-border">{months.map((row) => <MonthRow key={row.key} row={row} open={expandedMonth === row.key} onToggle={() => setExpandedMonth(expandedMonth === row.key ? null : row.key)} />)}</tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="staff-heading" className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 id="staff-heading" className="font-heading text-lg font-semibold">Orders by person</h2>
            <p className="mt-1 text-xs text-muted-foreground">{shortDate.format(new Date(`${periodStart}T00:00:00Z`))} – {shortDate.format(new Date(new Date(`${periodEnd}T00:00:00Z`).getTime() - 86_400_000))} · grouped by order creator</p>
          </div>
          {!loading && !error && <p className="text-sm font-medium tabular-nums">{staffOrders.length} orders · {money.format(sum(staffOrders).profit)} {sum(staffOrders).missingProfit ? "known profit" : "profit"}</p>}
        </div>
        {loading ? <div className="space-y-3 p-5" aria-label="Loading staff report">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-8 animate-pulse rounded bg-muted" />)}</div> : !error && staff.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">No shipped or completed orders in this reporting period.</p>
        ) : !error && (
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm">
            <thead className="bg-muted/70 text-xs text-muted-foreground"><tr>
              <th scope="col" className="px-5 py-3 text-left font-medium">Person</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Orders handled</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Revenue</th>
              <th scope="col" className="px-5 py-3 text-right font-medium">Known profit</th>
            </tr></thead>
            <tbody className="divide-y divide-border">{staff.map((person) => <FragmentRow key={person.id} person={person} open={expandedOwner === person.id} onToggle={() => setExpandedOwner(expandedOwner === person.id ? null : person.id)} />)}</tbody>
          </table></div>
        )}
      </section>
      <p className="text-xs text-muted-foreground">For orders created before creator tracking was added, the assigned owner is shown as a historical fallback.</p>
    </div>
  );
}

function FragmentRow({ person, open, onToggle }: { person: { id: string; name: string; orders: AnalyticsOrder[]; count: number; revenue: number; profit: number; missingProfit: number }; open: boolean; onToggle: () => void }) {
  return <>
    <tr className="hover:bg-muted/40">
      <th scope="row" className="px-5 py-3 text-left font-medium"><button type="button" aria-expanded={open} onClick={onToggle} className="inline-flex items-center gap-2 rounded text-left hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}{person.name}</button></th>
      <td className="px-5 py-3 text-right tabular-nums">{person.count}</td>
      <td className="px-5 py-3 text-right tabular-nums">{money.format(person.revenue)}</td>
      <td className="px-5 py-3 text-right tabular-nums font-semibold"><Profit value={person.profit} />{person.missingProfit > 0 && <span className="block text-xs font-normal text-muted-foreground">{person.missingProfit} cost pending</span>}</td>
    </tr>
    {open && <tr><td colSpan={4} className="bg-muted/30 px-5 py-3"><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-xs">
      <thead className="text-muted-foreground"><tr><th scope="col" className="py-2 text-left font-medium">Order</th><th scope="col" className="py-2 text-left font-medium">Date</th><th scope="col" className="py-2 text-left font-medium">Customer</th><th scope="col" className="py-2 text-right font-medium">Revenue</th><th scope="col" className="py-2 text-right font-medium">Profit</th></tr></thead>
      <tbody className="divide-y divide-border">{person.orders.map((order) => <tr key={order.id}>
        <td className="py-2"><Link href={`/orders/sales/${order.id}`} className="font-semibold text-primary underline-offset-2 hover:underline">{order.so_number}</Link></td>
        <td className="py-2 whitespace-nowrap">{shortDate.format(new Date(`${order.closed_date}T00:00:00Z`))}</td>
        <td className="py-2">{order.customer_name}</td>
        <td className="py-2 text-right tabular-nums">{money.format(order.revenue)}</td>
        <td className="py-2 text-right tabular-nums"><Profit value={order.profit} /></td>
      </tr>)}</tbody>
    </table></div></td></tr>}
  </>;
}

function MonthRow({ row, open, onToggle }: { row: { key: string; label: string; start: string; end: string; orders: AnalyticsOrder[]; count: number; revenue: number; profit: number; missingProfit: number }; open: boolean; onToggle: () => void }) {
  const periodEnd = new Date(new Date(`${row.end}T00:00:00Z`).getTime() - 86_400_000);
  return <>
    <tr className="hover:bg-muted/40">
      <th scope="row" className="px-5 py-3 text-left font-medium">
        <button type="button" aria-expanded={open} onClick={onToggle} className="inline-flex items-center gap-2 rounded text-left hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          <span>{row.label}<span className="block text-xs font-normal text-muted-foreground">{shortDate.format(new Date(`${row.start}T00:00:00Z`))} – {shortDate.format(periodEnd)}</span></span>
        </button>
      </th>
      <td className="px-5 py-3 text-right tabular-nums">{row.count}</td>
      <td className="px-5 py-3 text-right tabular-nums font-medium">{money.format(row.revenue)}</td>
      <td className="px-5 py-3 text-right tabular-nums font-medium"><Profit value={row.profit} />{row.missingProfit > 0 && <span className="block text-xs font-normal text-muted-foreground">{row.missingProfit} cost pending</span>}</td>
    </tr>
    {open && <tr><td colSpan={4} className="bg-muted/30 px-5 py-3">
      {row.orders.length === 0 ? <p className="py-3 text-center text-xs text-muted-foreground">No closed orders in this period.</p> :
        <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-xs">
          <thead className="text-muted-foreground"><tr><th scope="col" className="py-2 text-left font-medium">Order</th><th scope="col" className="py-2 text-left font-medium">Closed</th><th scope="col" className="py-2 text-left font-medium">Created by</th><th scope="col" className="py-2 text-right font-medium">Revenue</th><th scope="col" className="py-2 text-right font-medium">Profit</th></tr></thead>
          <tbody className="divide-y divide-border">{row.orders.map((order) => <tr key={order.id}>
            <td className="py-2"><Link href={`/orders/sales/${order.id}`} className="font-semibold text-primary underline-offset-2 hover:underline">{order.so_number}</Link></td>
            <td className="py-2 whitespace-nowrap">{shortDate.format(new Date(`${order.closed_date}T00:00:00Z`))}</td>
            <td className="py-2">{order.creator_name}{order.attribution === "historical_owner" ? " (owner fallback)" : ""}</td>
            <td className="py-2 text-right tabular-nums">{money.format(order.revenue)}</td>
            <td className="py-2 text-right tabular-nums"><Profit value={order.profit} /></td>
          </tr>)}</tbody>
        </table></div>}
    </td></tr>}
  </>;
}
