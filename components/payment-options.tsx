"use client";

import { Check } from "lucide-react";
import { PAYMENT, PAYMENT_METHODS } from "@/lib/config";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/types";
import { PaymentMark } from "./payment-mark";

const ACCENT: Record<PaymentMethod, string> = {
  ecocash: "from-[#e8f0fb] via-white to-white",
  innbucks: "from-[#eceff7] via-white to-white",
  onemoney: "from-[#fff1e3] via-white to-white",
  cash: "from-[#e8f3ea] via-white to-white",
};

function destination(method: PaymentMethod) {
  switch (method) {
    case "ecocash":
      return `Send to ${PAYMENT.ecocashNumber}`;
    case "innbucks":
      return `Handle ${PAYMENT.innbucksHandle}`;
    case "onemoney":
      return `Send to ${PAYMENT.onemoneyNumber}`;
    case "cash":
      return "Bring USD to the Bite Box window";
  }
}

export function PaymentOptions({
  value,
  onChange,
  name = "payment",
  showHint = true,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  name?: string;
  showHint?: boolean;
}) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5">
        {PAYMENT_METHODS.map((method) => {
          const selected = value === method.id;
          return (
            <label
              key={method.id}
              className={cn(
                "group relative flex cursor-pointer flex-col items-center rounded-[1.4rem] border bg-gradient-to-b px-2.5 pb-3 pt-3.5 text-center transition-all duration-200",
                ACCENT[method.id],
                selected
                  ? "border-chili shadow-[0_10px_0_rgba(194,60,34,0.12)] ring-2 ring-chili/15"
                  : "border-line shadow-[0_1px_0_rgba(28,20,16,0.05)] hover:-translate-y-0.5 hover:border-chili/35 hover:shadow-[0_14px_24px_rgba(28,20,16,0.08)]",
              )}
            >
              <input
                type="radio"
                name={name}
                className="sr-only"
                checked={selected}
                onChange={() => onChange(method.id)}
              />
              <span
                className={cn(
                  "absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full border text-white transition",
                  selected
                    ? "border-chili bg-chili"
                    : "border-line bg-white text-transparent group-hover:border-chili/40",
                )}
                aria-hidden
              >
                <Check className="h-3 w-3" strokeWidth={3.2} />
              </span>
              <PaymentMark
                method={method.id}
                className={cn(
                  "h-[3.35rem] w-[3.35rem] shadow-[0_8px_16px_rgba(28,20,16,0.12)] transition-transform duration-200",
                  selected && "scale-105",
                )}
              />
              <span className="mt-2.5 block text-sm font-black leading-none">{method.label}</span>
              <span className="mt-1 block text-[11px] leading-snug text-muted">{method.hint}</span>
              {method.id === "ecocash" ? (
                <span className="mt-1.5 rounded-full bg-chili px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-white">
                  Popular
                </span>
              ) : (
                <span className="mt-1.5 h-[18px]" />
              )}
            </label>
          );
        })}
      </div>
      {showHint ? (
        <p className="mt-2.5 rounded-2xl bg-paper px-3 py-2 text-[12px] font-semibold leading-snug text-muted">
          <span className="font-black text-ink">
            {PAYMENT_METHODS.find((method) => method.id === value)?.label}
          </span>
          {" · "}
          {destination(value)}
        </p>
      ) : null}
    </div>
  );
}
