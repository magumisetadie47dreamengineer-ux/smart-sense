"use client";

import { usePathname } from "next/navigation";
import { SiteFooter } from "./site-footer";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const smartSense = path.startsWith("/smart-sense");
  return (
    <>
      <div className={`flex flex-1 flex-col ${smartSense ? "ss-app" : ""}`}>{children}</div>
      {smartSense ? null : <SiteFooter />}
    </>
  );
}
