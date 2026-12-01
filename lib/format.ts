import type { OrderStatus, PaymentMethod } from "./types";

export function formatUsd(amount: number) {
  return `$${amount.toFixed(2)}`;
}

export function statusLabel(status: OrderStatus) {
  switch (status) {
    case "awaiting_payment":
      return "Awaiting payment";
    case "payment_sent":
      return "Payment sent — kitchen checking";
    case "paid":
      return "Paid · kitchen preparing";
    case "ready":
      return "Ready for collection";
    case "collected":
      return "Collected";
    case "cancelled":
      return "Cancelled";
  }
}

export function paymentLabel(method: PaymentMethod) {
  switch (method) {
    case "ecocash":
      return "EcoCash";
    case "innbucks":
      return "InnBucks";
    case "onemoney":
      return "OneMoney";
    case "cash":
      return "Cash";
  }
}
