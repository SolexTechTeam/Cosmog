"use client";

import { useState, useRef, useEffect } from "react";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { AetherRequestError, type ShipmentShortfall } from "@/lib/aether-client";
import { ChevronDown } from "lucide-react";

const transitionDescriptions: Record<string, string> = {
  cancelled: "Releases all inventory reservations",
  returned: "Reverses fulfillment, returns stock",
  shipped: "Fulfills existing allocations",
  received: "Receives inventory into lots",
};

export interface OrderStatusOption {
  label: string;
  value: string;
}

interface OrderStatusWidgetProps {
  status: string;
  options: OrderStatusOption[];
  allowedTransitions?: string[];
  onUpdate: (status: string) => Promise<void>;
  isComplete?: boolean;
  skipConfirm?: boolean;
  label?: string;
  useNativeSelect?: boolean;
  showErrorDialog?: boolean;
  transitionDescriptionOverrides?: Record<string, string>;
  confirmConfigOverrides?: Partial<Record<string, { title: string; description: string; confirmLabel: string; variant: "destructive" | "primary" }>>;
}

const statusColors: Record<string, string> = {
  open: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-150",
  shipped: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-150",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-150",
  cancelled: "bg-red-100 text-red-800 border-red-200 hover:bg-red-150",
  returned: "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-150",
  draft: "bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-150",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-150",
  "in transit": "bg-indigo-100 text-indigo-800 border-indigo-200 hover:bg-indigo-150",
  received: "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-150",
};

const confirmConfig: Record<string, { title: string; description: string; confirmLabel: string; variant: "destructive" | "primary" }> = {
  cancelled: {
    title: "Cancel this order?",
    description: "This will release all inventory reservations for this order.",
    confirmLabel: "Cancel Order",
    variant: "destructive",
  },
  returned: {
    title: "Return this order?",
    description: "This will reverse fulfillment and return inventory to stock.",
    confirmLabel: "Return Order",
    variant: "destructive",
  },
  shipped: {
    title: "Mark as shipped?",
    description: "Warehouse lines must be fully allocated from on-hand stock before shipping.",
    confirmLabel: "Mark Shipped",
    variant: "primary",
  },
  received: {
    title: "Mark as received?",
    description: "This will receive inventory into lots from this purchase order.",
    confirmLabel: "Mark Received",
    variant: "primary",
  },
};

export default function OrderStatusWidget({
  status,
  options,
  allowedTransitions,
  onUpdate,
  isComplete = false,
  skipConfirm = false,
  label,
  useNativeSelect = false,
  showErrorDialog = false,
  transitionDescriptionOverrides,
  confirmConfigOverrides,
}: OrderStatusWidgetProps) {
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<{ target: string; message: string; shortfalls?: ShipmentShortfall[] } | null>(null);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  async function executeTransition(nextStatus: string) {
    if (allowedTransitions && !allowedTransitions.includes(nextStatus)) {
      setError({ target: nextStatus, message: `Cannot transition from ${status} to ${nextStatus}.` });
      return;
    }
    setUpdating(true);
    setError(null);
    try {
      await onUpdate(nextStatus);
    } catch (caughtError) {
      const msg = caughtError instanceof Error ? caughtError.message : "Unable to update status.";
      setError({
        target: nextStatus,
        message: msg,
        shortfalls: caughtError instanceof AetherRequestError ? caughtError.shipmentShortfalls : undefined,
      });
      console.error("Status transition failed:", msg);
    } finally {
      setUpdating(false);
    }
  }

  function handleSelect(nextStatus: string) {
    if (nextStatus === status || isComplete || (allowedTransitions && !allowedTransitions.includes(nextStatus))) return;
    setOpen(false);

    if (!skipConfirm && nextStatus in confirmConfig) {
      setPendingStatus(nextStatus);
    } else {
      executeTransition(nextStatus);
    }
  }

  function handleConfirm() {
    if (!pendingStatus) return;
    const next = pendingStatus;
    setPendingStatus(null);
    executeTransition(next);
  }

  function handleCancelConfirm() {
    setPendingStatus(null);
  }

  const currentLabel = options.find((o) => o.value === status)?.label ?? status;
  const transitionOptions = allowedTransitions ? options.filter((o) => allowedTransitions.includes(o.value)) : options;
  const hasTransitions = !allowedTransitions || transitionOptions.length > 0;
  const btnColors = statusColors[status] ?? "bg-gray-100 text-gray-700 border-gray-200";
  const dialogConfig = pendingStatus ? confirmConfigOverrides?.[pendingStatus] ?? confirmConfig[pendingStatus] : null;
  const allocationError = error?.target === "shipped" && error.message.includes("fully allocated on-hand inventory");
  const shortfalls = error?.shortfalls?.filter((line) => line.quantity_allocated_on_hand !== line.quantity_required) ?? [];
  const legacyQuantity = allocationError && !shortfalls.length ? error.message.match(/\((\d+) of (\d+) units\)/) : null;

  return (
    <div ref={ref} className="relative">
      {useNativeSelect ? (
        <span className={`relative inline-flex rounded-md border has-disabled:opacity-60 ${btnColors}`}>
          <select
            aria-label={label}
            value={status}
            disabled={isComplete || !hasTransitions || updating}
            onChange={(event) => handleSelect(event.target.value)}
            className="h-6 appearance-none rounded-md bg-transparent pr-6 pl-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <option value={status}>{currentLabel}</option>
            {transitionOptions.filter((option) => option.value !== status).map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-1.5 size-3 -translate-y-1/2" />
        </span>
      ) : (
        <>
          <button
            type="button"
            aria-label={label}
            aria-expanded={!isComplete && hasTransitions ? open : undefined}
            onClick={() => !isComplete && hasTransitions && !updating && setOpen(!open)}
            disabled={isComplete || !hasTransitions || updating}
            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-0.5 text-sm font-semibold capitalize shadow-sm transition-colors disabled:opacity-60 ${btnColors}`}
          >
            {currentLabel}
            {!isComplete && hasTransitions && <ChevronDown size={14} />}
          </button>

          {open && (
            <div className="absolute left-0 top-full z-50 mt-1 w-52 rounded-lg border border-border bg-card py-1 shadow-xl">
              {transitionOptions
                .filter((o) => o.value !== status)
                .map((option) => {
                  const description = transitionDescriptionOverrides?.[option.value] ?? transitionDescriptions[option.value];
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleSelect(option.value)}
                      className="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-muted transition-colors"
                    >
                      <span className="flex w-full items-center justify-between">
                        <span className="text-muted-foreground">Transition to</span>
                        <StatusBadge status={option.value} />
                      </span>
                      {description && (
                        <span className="mt-0.5 text-[11px] text-muted-foreground">{description}</span>
                      )}
                    </button>
                  );
                })}
            </div>
          )}

        </>
      )}

      {error && (showErrorDialog ? (
        <Dialog
          compact
          flushBody={allocationError}
          title={allocationError
            ? "Unable to Ship: Not fully Allocated"
            : error.target === "shipped" ? "Unable to Ship" : "Unable to update status"}
          width={420}
          onClose={() => setError(null)}
        >
          {allocationError ? (
            <div className="space-y-3 text-sm text-foreground">
              <div role="alert" className="space-y-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 font-semibold tabular-nums text-amber-900 empty:hidden dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                {shortfalls.map((line, index) => (
                  <p key={index} className="wrap-break-word">
                    {shortfalls.length > 1 ? line.product_name : "Current allocation"}: {line.quantity_allocated_on_hand} out of {line.quantity_required}
                  </p>
                ))}
                {legacyQuantity && <p>Current allocation: {legacyQuantity[1]} out of {legacyQuantity[2]}</p>}
              </div>
              <p>Once you have enough stock to allocate to this sale order, it will be able to ship.</p>
            </div>
          ) : <p role="alert" className="whitespace-pre-line text-sm text-foreground">{error.message}</p>}
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setError(null)}
              className={`rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 ${allocationError ? "w-full" : ""}`}
            >
              OK
            </button>
          </div>
        </Dialog>
      ) : <p role="alert" className="text-xs text-destructive">{error.message}</p>)}

      {dialogConfig && pendingStatus && (
        <ConfirmDialog
          title={dialogConfig.title}
          description={dialogConfig.description}
          confirmLabel={dialogConfig.confirmLabel}
          variant={dialogConfig.variant}
          onConfirm={handleConfirm}
          onCancel={handleCancelConfirm}
          loading={updating}
        />
      )}
    </div>
  );
}
