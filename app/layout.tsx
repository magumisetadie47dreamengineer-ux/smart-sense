import type { Metadata } from "next";
import { AppChrome } from "@/components/app-chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bite Box · NUST",
  description:
    "Order from Bite Box at NUST, pick a collection time, and pay with EcoCash or InnBucks using a unique order code.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col text-ink">
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
