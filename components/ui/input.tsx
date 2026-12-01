import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-2xl border border-line bg-paper px-3 text-sm font-semibold text-ink outline-none focus:border-chili",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
