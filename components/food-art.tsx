"use client";

import { useState } from "react";

const FALLBACK: Record<string, { bg: string; dish: string }> = {
  "chicken-chips": { bg: "#fde68a", dish: "🍗" },
  "beef-sadza": { bg: "#fed7aa", dish: "🍲" },
  "chicken-rice": { bg: "#fecaca", dish: "🍛" },
  "veg-rice": { bg: "#bbf7d0", dish: "🥗" },
  "russian-chips": { bg: "#fef3c7", dish: "🌭" },
  "smash-burger": { bg: "#fdba74", dish: "🍔" },
  "chicken-burger": { bg: "#fca5a5", dish: "🍔" },
  boerewors: { bg: "#fcd34d", dish: "🌭" },
  "extra-sadza": { bg: "#f5d0a9", dish: "🥣" },
  "extra-chips": { bg: "#fde047", dish: "🍟" },
  coleslaw: { bg: "#d9f99d", dish: "🥬" },
  coke: { bg: "#fecaca", dish: "🥤" },
  mazoe: { bg: "#fdba74", dish: "🧃" },
  "cream-soda": { bg: "#bbf7d0", dish: "🥤" },
  water: { bg: "#bae6fd", dish: "💧" },
};

export function FoodArt({
  id,
  src,
  alt = "",
  className = "h-24 w-full",
}: {
  id: string;
  src?: string;
  alt?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const look = FALLBACK[id] ?? { bg: "#fde68a", dish: "🍔" };
  const image = src || `/food/${id}.jpg`;

  if (failed) {
    return (
      <div
        className={`grid place-items-center overflow-hidden rounded-2xl text-5xl ${className}`}
        style={{ background: `radial-gradient(circle at 30% 20%, #fff 0%, ${look.bg} 70%)` }}
        aria-hidden
      >
        {look.dish}
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-2xl bg-paper-deep ${className}`}>
      <img
        src={image}
        alt={alt}
        className="h-full w-full object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
