import * as React from "react";
import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      className={cn("block text-xs font-black uppercase tracking-wide text-muted", className)}
      {...props}
    />
  );
}

export { Label };
