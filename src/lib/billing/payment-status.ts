/**
 * Transaction statuses that mean money was received. fulfillPaymentTransaction writes "PAID";
 * the others come from older rows and providers. Every revenue figure must use this one list.
 */
export const PAID_TRANSACTION_STATUSES = ["PAID", "COMPLETED", "success", "SUCCESS"] as const;

export function isPaidTransactionStatus(status: string | null | undefined): boolean {
  return (PAID_TRANSACTION_STATUSES as readonly string[]).includes(status ?? "");
}
