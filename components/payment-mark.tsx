import type { PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";

const MARK: Record<
  PaymentMethod,
  { src: string; alt: string; box: string; img: string }
> = {
  ecocash: {
    src: "/payments/ecocash.png",
    alt: "EcoCash",
    box: "bg-white",
    img: "object-contain p-1",
  },
  innbucks: {
    src: "/payments/innbucks.jpg",
    alt: "InnBucks",
    box: "bg-[#0b1f4d]",
    img: "object-cover object-left origin-[18%_center] scale-[2.15]",
  },
  onemoney: {
    src: "/payments/onemoney.webp",
    alt: "OneMoney",
    box: "bg-white",
    img: "object-contain p-[1px]",
  },
  cash: {
    src: "/payments/cash.jpg",
    alt: "US dollar cash",
    box: "bg-[#14532d]",
    img: "object-cover object-[center_42%]",
  },
};

export function PaymentMark({
  method,
  className = "h-11 w-11",
}: {
  method: PaymentMethod;
  className?: string;
}) {
  const mark = MARK[method];
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-2xl ring-1 ring-black/10",
        mark.box,
        className,
      )}
    >
      <img src={mark.src} alt={mark.alt} className={cn("absolute inset-0 h-full w-full", mark.img)} />
    </span>
  );
}
