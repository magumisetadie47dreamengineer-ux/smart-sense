"use client";

import { useState } from "react";
import { PaymentMark } from "@/components/payment-mark";
import { PAYMENT } from "@/lib/config";
import { formatUsd, paymentLabel } from "@/lib/format";
import type { Order } from "@/lib/types";

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-full border border-line bg-white px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink hover:border-chili"
    >
      {copied ? "Copied" : label}
    </button>
  );
}

export function PaymentGuide({ order }: { order: Order }) {
  if (order.paymentMethod === "cash") {
    return (
      <div className="rounded-3xl border border-line bg-white p-5">
        <div className="flex items-center gap-3">
          <PaymentMark method="cash" className="h-12 w-12" />
          <p className="text-sm font-black uppercase tracking-[0.2em] text-leaf">
            Cash at the window
          </p>
        </div>
        <p className="mt-2 text-lg font-semibold">
          Bring {formatUsd(order.total)} when you collect. Quote code{" "}
          <span className="font-mono">{order.code}</span>.
        </p>
      </div>
    );
  }

  const destination =
    order.paymentMethod === "ecocash"
      ? PAYMENT.ecocashNumber
      : order.paymentMethod === "innbucks"
        ? PAYMENT.innbucksHandle
        : PAYMENT.onemoneyNumber;

  const steps =
    order.paymentMethod === "ecocash"
      ? [
          `Dial *151*2*1*${PAYMENT.ecocashNumber.replace(/\s/g, "")}*${order.total.toFixed(2)}#`,
          `Use ${order.code} as the reference / payment note.`,
          "Tap “I’ve paid” below so the kitchen can match the EcoCash SMS.",
        ]
      : order.paymentMethod === "innbucks"
        ? [
            `Send ${formatUsd(order.total)} to InnBucks handle ${PAYMENT.innbucksHandle}.`,
            `Put ${order.code} in the payment note — this is how kitchen matches you.`,
            "Tap “I’ve paid” when the transfer goes through.",
          ]
        : [
            `Send ${formatUsd(order.total)} to OneMoney ${PAYMENT.onemoneyNumber}.`,
            `Reference must be ${order.code}.`,
            "Tap “I’ve paid” after you send.",
          ];

  return (
    <div className="rounded-3xl border border-chili/30 bg-white p-5 shadow-[0_12px_0_rgba(194,60,34,0.12)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <PaymentMark method={order.paymentMethod} className="h-12 w-12" />
          <p className="text-sm font-black uppercase tracking-[0.2em] text-chili">
            Pay with {paymentLabel(order.paymentMethod)}
          </p>
        </div>
        <CopyButton value={order.code} label="Copy code" />
      </div>
      <p className="mt-3 text-3xl font-black tracking-tight">{formatUsd(order.total)}</p>
      <p className="mt-1 text-sm text-muted">
        Send to <span className="font-bold text-ink">{destination}</span>
      </p>
      <ol className="mt-4 space-y-2 text-sm leading-6">
        {steps.map((step) => (
          <li key={step} className="flex gap-3">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-chili" />
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
