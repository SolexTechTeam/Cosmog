import { useRef } from "react";

/**
 * Returns a stable idempotency key for an order-creation payload.
 * Retrying the same payload (a double click, a dropped response) reuses the key, so Aether
 * returns the original order. Any change to the payload gets a fresh key.
 */
export function useOrderRequestKey() {
  const attempt = useRef<{ signature: string; key: string } | null>(null);
  return (payload: unknown) => {
    const signature = JSON.stringify(payload);
    if (attempt.current?.signature !== signature) {
      attempt.current = { signature, key: crypto.randomUUID() };
    }
    return attempt.current.key;
  };
}
