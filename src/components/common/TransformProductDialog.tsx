"use client";

import { useMemo, useState, type FormEvent } from "react";
import { queryKeys, useApi, useInvalidate } from "@/hooks/useApi";
import { AetherClient } from "@/lib/aether-client";
import { cn } from "@/lib/utils";
import { Dialog } from "@/components/ui/dialog";
import { Input, TextArea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import type { InventoryLot } from "@/types";

const inputClass = "h-8 w-full min-w-0 text-sm font-normal";
const fieldClass = "grid min-w-0 gap-1 text-sm font-medium";

function compareLotDates(left: string | null, right: string | null) {
  if (left === right) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return left < right ? -1 : 1;
}

function suggestedOutputCost(lots: InventoryLot[], sourceQuantity: number, outputQuantity: number) {
  if (!Number.isSafeInteger(sourceQuantity) || sourceQuantity < 1 || !Number.isSafeInteger(outputQuantity) || outputQuantity < 1) {
    return "";
  }

  let remaining = sourceQuantity;
  let costCents = BigInt(0);
  for (const lot of lots) {
    const available = lot.quantity_on_hand - lot.quantity_reserved;
    if (available <= 0) continue;
    const taken = Math.min(remaining, available);
    costCents += BigInt(Math.round(lot.unit_cost * 100)) * BigInt(taken);
    remaining -= taken;
    if (remaining === 0) {
      const outputUnits = BigInt(outputQuantity);
      const outputCents = (costCents + outputUnits / BigInt(2)) / outputUnits;
      return (Number(outputCents) / 100).toFixed(2);
    }
  }

  return "";
}

interface ConvertProductsButtonProps {
  className?: string;
  initialOutputProductId?: string;
  disabled?: boolean;
  onTransformed?: () => void;
}

export function ConvertProductsButton({ className, initialOutputProductId, disabled, onTransformed }: ConvertProductsButtonProps = {}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        className={cn("h-8 shrink-0 whitespace-nowrap rounded-md border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-60", className)}
      >
        Convert Products
      </button>
      {open && <TransformProductDialog
        initialOutputProductId={initialOutputProductId}
        onClose={() => setOpen(false)}
        onTransformed={onTransformed}
      />}
    </>
  );
}

interface TransformProductDialogProps {
  initialOutputProductId?: string;
  onClose: () => void;
  onTransformed?: () => void;
}

function TransformProductDialog({ initialOutputProductId = "", onClose, onTransformed }: TransformProductDialogProps) {
  const { data, loading, error: stockError, refetch } = useApi(
    [...queryKeys.stockStatus],
    () => AetherClient.getStockStatus(),
    { refetchOnMount: "always" },
  );
  const invalidate = useInvalidate();
  const { toast } = useToast();
  const items = data ?? [];
  const sourceItems = items.filter((item) => item.qty_available > 0);
  const [sourceProductId, setSourceProductId] = useState("");
  const [targetProductId, setTargetProductId] = useState(initialOutputProductId);
  const [sourceQuantity, setSourceQuantity] = useState("");
  const [outputQuantity, setOutputQuantity] = useState("");
  const [unitCostOverride, setUnitCostOverride] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: sourceLots, loading: loadingLots, error: lotsError, refetch: refetchLots } = useApi(
    [...queryKeys.inventoryLots, sourceProductId],
    () => AetherClient.getInventoryLots({ product_id: sourceProductId, status: "on_hand" }),
    { enabled: Boolean(sourceProductId), staleTime: 0 },
  );
  const fifoLots = useMemo(() => [...(sourceLots ?? [])].sort((a, b) =>
    compareLotDates(a.received_at, b.received_at) || compareLotDates(a.created_at, b.created_at),
  ), [sourceLots]);
  const sourceQty = Number(sourceQuantity);
  const outputQty = Number(outputQuantity);
  const suggestedCost = suggestedOutputCost(fifoLots, sourceQty, outputQty);
  const targetUnitCost = unitCostOverride ?? suggestedCost;

  const source = items.find((item) => item.product_id === sourceProductId);
  const targets = items.filter((item) => item.product_id !== sourceProductId);

  function chooseSource(productId: string) {
    setSourceProductId(productId);
    const target = items.find((item) => item.product_id === initialOutputProductId && item.product_id !== productId);
    setTargetProductId(target?.product_id ?? "");
    setUnitCostOverride(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const unitCost = Number(targetUnitCost);

    if (!source || !targetProductId) {
      setError("Select the source and output products.");
      return;
    }
    if (!Number.isInteger(sourceQty) || sourceQty < 1 || sourceQty > source.qty_available) {
      setError(`Source quantity must be between 1 and ${source.qty_available}.`);
      return;
    }
    if (!Number.isInteger(outputQty) || outputQty < 1) {
      setError("Output quantity must be a whole number of at least 1.");
      return;
    }
    if (!targetUnitCost.trim() || !Number.isFinite(unitCost) || unitCost < 0) {
      setError("Enter a valid target unit cost.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await AetherClient.transformInventory({
        from_product_id: sourceProductId,
        to_product_id: targetProductId,
        source_quantity: sourceQty,
        output_quantity: outputQty,
        target_unit_cost: unitCost,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to convert inventory.");
      void refetch();
      void refetchLots();
      return;
    } finally {
      setSaving(false);
    }

    for (const key of [
      queryKeys.stockStatus, queryKeys.inventoryLots, queryKeys.inventorySummary, queryKeys.ledger,
      queryKeys.allocationRoot, queryKeys.inventoryAllocationsRoot, queryKeys.demandPriority, queryKeys.salePriceSuggestions,
    ]) {
      void invalidate([...key]);
    }
    onTransformed?.();
    toast("Product conversion recorded");
    onClose();
  }

  return (
    <Dialog
      compact
      flushBody
      classNames={{ container: "px-6! sm:px-8!", body: "px-0! pt-2! pb-0!" }}
      loading={saving}
      onClose={onClose}
      title="Convert Products"
      width={480}
    >
      <form onSubmit={submit}>
        <p className="mb-3 text-sm text-muted-foreground">Available source stock becomes a new output lot.</p>
        {(stockError || error) && <p role="alert" className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error ?? stockError}</p>}
        {stockError && <button type="button" onClick={() => void refetch()} className="mb-3 text-sm font-medium text-primary">Retry loading stock</button>}
        <div className="grid gap-2.5">
          <label className={fieldClass}>
            Source Product
            <Select searchable required value={sourceProductId} onChange={(event) => chooseSource(event.target.value)} className={inputClass} disabled={saving || loading || sourceItems.length === 0}>
              <option value="">{loading ? "Loading stock…" : sourceItems.length ? "Select source product" : "No available stock"}</option>
              {sourceItems.map((item) => <option key={item.product_id} value={item.product_id}>{item.name} ({item.qty_available} available)</option>)}
            </Select>
          </label>
          <label className={fieldClass}>
            Output Product
            <Select searchable required value={targetProductId} onChange={(event) => { setTargetProductId(event.target.value); setUnitCostOverride(null); }} className={inputClass} disabled={saving || !sourceProductId}>
              <option value="">Select output product</option>
              {targets.map((item) => <option key={item.product_id} value={item.product_id}>{item.name}</option>)}
            </Select>
          </label>
          <div className="grid grid-cols-2 items-start gap-3">
            <label className={fieldClass}>
              Source Quantity
              <Input required type="number" min="1" max={source?.qty_available} step="1" value={sourceQuantity} onChange={(event) => { setSourceQuantity(event.target.value); setUnitCostOverride(null); }} placeholder="e.g. 2" className={inputClass} disabled={saving} />
              {source && <span className="text-xs font-normal text-muted-foreground">{source.qty_available} available</span>}
            </label>
            <label className={fieldClass}>
              Output Quantity
              <Input required type="number" min="1" step="1" value={outputQuantity} onChange={(event) => { setOutputQuantity(event.target.value); setUnitCostOverride(null); }} placeholder="e.g. 72" className={inputClass} disabled={saving} />
            </label>
          </div>
          <label className={fieldClass}>
            Output Unit Cost (AUD)
            <Input required type="number" min="0" step="0.01" value={targetUnitCost} onChange={(event) => setUnitCostOverride(event.target.value)} placeholder="0.00" className={inputClass} disabled={saving} aria-describedby={sourceProductId ? "conversion-cost-help" : undefined} />
          </label>
          {sourceProductId && (
            <p id="conversion-cost-help" className="-mt-1 text-xs text-muted-foreground">
              {lotsError ? "Couldn’t load landed costs. Enter the output unit cost manually."
                : loadingLots ? "Loading source landed costs…"
                : "Suggested cost is the total landed cost of the source units divided by the output quantity."}
            </p>
          )}
          <label className={fieldClass}>
            Notes
            <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className="w-full font-normal" placeholder="e.g. Opened two cases into 72 boxes" disabled={saving} />
          </label>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">The inventory history will show a negative conversion for the source and a positive conversion for the output.</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="h-8 rounded-md px-3 text-sm hover:bg-muted">Cancel</button>
          <button type="submit" disabled={saving || loading || sourceItems.length === 0} className="h-8 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-60">{saving ? "Converting…" : "Convert Products"}</button>
        </div>
      </form>
    </Dialog>
  );
}
