"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AetherClient } from "@/lib/aether-client";
import { useApi, queryKeys } from "@/hooks/useApi";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { Product, SaleOrder } from "@/types";

const inputClass = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring";

interface Line {
  key: string;
  id?: string;
  product_id: string;
  quantity: string;
  unit_price: string;
}

let newLineCounter = 0;
const blankLine = (): Line => ({ key: `new-${newLineCounter++}`, product_id: "", quantity: "1", unit_price: "" });

export default function EditSaleOrderItemsDialog({ saleOrder, onClose, onSaved }: {
  saleOrder: SaleOrder;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}) {
  const { data: fetchedProducts } = useApi<Product[]>([...queryKeys.products], () => AetherClient.getProducts());
  const products = useMemo(() => fetchedProducts ?? [], [fetchedProducts]);
  const otherLines = (saleOrder.items ?? []).filter((item) => (item.status ?? saleOrder.status) !== "open");
  const [lines, setLines] = useState<Line[]>(() => (saleOrder.items ?? [])
    .filter((item) => (item.status ?? saleOrder.status) === "open")
    .map((item) => ({ key: item.id, id: item.id, product_id: item.product_id, quantity: String(item.quantity), unit_price: String(item.unit_price) })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productName = (id: string) => products.find((product) => product.id === id)?.name
    ?? saleOrder.items?.find((item) => item.product_id === id)?.product?.name ?? id;
  const update = (key: string, changes: Partial<Line>) => setLines((current) => current.map((line) => line.key === key ? { ...line, ...changes } : line));

  const invalid = lines.length === 0 || lines.some((line) => (
    !line.product_id
    || !Number.isInteger(Number(line.quantity)) || Number(line.quantity) < 1
    || line.unit_price.trim() === "" || !Number.isFinite(Number(line.unit_price)) || Number(line.unit_price) < 0
  ));
  const total = lines.reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unit_price) || 0), 0);

  async function save() {
    if (invalid || saving) return;
    try {
      setSaving(true);
      setError(null);
      await AetherClient.replaceSaleOrderItems(saleOrder.id, lines.map((line) => ({
        ...(line.id ? { id: line.id } : {}),
        product_id: line.product_id,
        quantity: Number(line.quantity),
        unit_price: Number(line.unit_price),
      })));
      await onSaved();
      onClose();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update items.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      compact
      description="Changes reserve or release stock automatically. Lines you remove are cancelled and drop out of the total."
      loading={saving}
      onClose={onClose}
      title={`Edit items · ${saleOrder.so_number}`}
      width={720}
    >
      {error && <p role="alert" className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
      <div className="space-y-3">
        <div className="hidden grid-cols-[minmax(0,1fr)_5.5rem_7rem_2rem] gap-2 text-xs font-medium text-muted-foreground sm:grid">
          <span>Product</span><span>Qty</span><span>Unit price</span><span />
        </div>
        {lines.map((line, index) => (
          <div key={line.key} className="grid grid-cols-[minmax(0,1fr)_5.5rem_7rem_2rem] items-center gap-2">
            {line.id ? (
              <span className="truncate text-sm font-medium" title={productName(line.product_id)}>{productName(line.product_id)}</span>
            ) : (
              <Select searchable aria-label={`Product ${index + 1}`} value={line.product_id} onChange={(event) => update(line.key, { product_id: event.target.value })} className={inputClass}>
                <option value="">Select product</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.category}</option>)}
              </Select>
            )}
            <Input aria-label={`Quantity ${index + 1}`} type="number" min="1" step="1" value={line.quantity} onChange={(event) => update(line.key, { quantity: event.target.value })} className={inputClass} />
            <Input aria-label={`Unit price ${index + 1}`} type="number" min="0" step="0.01" value={line.unit_price} onChange={(event) => update(line.key, { unit_price: event.target.value })} className={inputClass} />
            <button type="button" aria-label={`Remove line ${index + 1}`} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))} className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-40">
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setLines((current) => [...current, blankLine()])} className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
          <Plus aria-hidden="true" className="size-3.5" />Add item
        </button>
        {otherLines.length > 0 && <p className="text-xs text-muted-foreground">{otherLines.length} shipped or cancelled line{otherLines.length === 1 ? "" : "s"} can&apos;t be edited here.</p>}
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
        <span className="text-sm text-muted-foreground">Items subtotal <span className="ml-1 font-semibold tabular-nums text-foreground">${total.toFixed(2)}</span></span>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="h-9 rounded-md border border-input px-4 text-sm hover:bg-muted disabled:opacity-50">Cancel</button>
          <button type="button" onClick={save} disabled={invalid || saving} className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">{saving ? "Saving..." : "Save items"}</button>
        </div>
      </div>
    </Dialog>
  );
}
