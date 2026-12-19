import type { SaleOrderReport } from "@/types";
import ProductRanking from "./ProductRanking";
import RevenuePie, { type PieSlice } from "./RevenuePie";

const aud = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const ownerTones = ["orange", "ink", "gray", "midGray", "charcoal", "silver"] as const;

function money(value: number | null) {
  return value === null ? "—" : aud.format(value);
}

export default function Top5AndRevOwnerGroup({
  owners, revenue, profit,
}: {
  owners: SaleOrderReport["owners"];
  revenue: NonNullable<SaleOrderReport["top_products_by_revenue"]>;
  profit: NonNullable<SaleOrderReport["top_products_by_profit"]>;
}) {
  const ownerSlices: PieSlice[] = owners.slice(0, 5).map((owner, index) => ({
    label: owner.owner_name, value: owner.order_total, tone: ownerTones[index],
  }));
  if (owners.length > 5) ownerSlices.push({
    label: "Other owners", value: owners.slice(5).reduce((sum, owner) => sum + owner.order_total, 0), tone: "silver",
  });
  return (
    <section aria-label="Top 5 and Rev Owner group" className="@container/report">
      <div className="grid gap-4 @3xl/report:grid-cols-2">
        <div className="grid min-w-0 gap-4">
          <ProductRanking products={revenue} metric="revenue" />
          <ProductRanking products={profit} metric="known_profit" />
        </div>
        <RevenuePie title="Revenue by assigned owner" slices={ownerSlices} empty="No owner revenue in this period." compact>
          {owners.length ? (
            <div className="mt-5 overflow-x-auto rounded-md border border-gray-200">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-left font-medium">Owner</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Orders</th>
                    <th scope="col" className="px-3 py-2.5 text-right font-medium">Revenue</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-right font-medium">Known profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {owners.map((owner) => (
                    <tr key={owner.owner_id ?? "unassigned"} className="border-t border-border">
                      <th scope="row" className="px-3 py-2.5 text-left font-medium">{owner.owner_name}</th>
                      <td className="px-3 py-2.5 text-right tabular-nums">{owner.order_count}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{money(owner.order_total)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{money(owner.known_profit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </RevenuePie>
      </div>
    </section>
  );
}
