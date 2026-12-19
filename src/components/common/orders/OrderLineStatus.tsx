"use client";

import OrderStatusWidget from "./OrderStatusWidget";
import {
  getPurchaseOrderTransitions, getSaleOrderTransitions,
  purchaseOrderStatusOptions, saleOrderStatusOptions,
} from "@/lib/order-status";

export default function OrderLineStatus({
  kind, status, productName, onUpdate,
}: {
  kind: "purchase" | "sale";
  status: string;
  productName: string;
  onUpdate: (status: string) => Promise<void>;
}) {
  const purchase = kind === "purchase";

  return (
    <OrderStatusWidget
      label={`Status for ${productName}: ${status}`}
      status={status}
      options={purchase ? purchaseOrderStatusOptions : saleOrderStatusOptions}
      allowedTransitions={purchase ? getPurchaseOrderTransitions(status) : getSaleOrderTransitions(status)}
      useNativeSelect
      showErrorDialog={kind === "sale"}
      confirmConfigOverrides={{
        cancelled: {
          title: "Cancel this line?",
          description: "Inventory reservations for this line will be released.",
          confirmLabel: "Cancel line",
          variant: "destructive",
        },
        returned: {
          title: "Return this line?",
          description: "Stock shipped for this line will be returned to inventory.",
          confirmLabel: "Return line",
          variant: "destructive",
        },
        shipped: {
          title: "Ship this line?",
          description: "The allocations for this line will be fulfilled.",
          confirmLabel: "Ship line",
          variant: "primary",
        },
        received: {
          title: "Receive this line?",
          description: "This line’s incoming stock will become on-hand.",
          confirmLabel: "Receive line",
          variant: "primary",
        },
      }}
      onUpdate={onUpdate}
    />
  );
}
