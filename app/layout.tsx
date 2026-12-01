import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart-Sense · Permeable roadways",
  description:
    "Laboratory console for sensor-guided clogging control on permeable pavement: moisture, pressure, infiltration and localised air flushing.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="ss-app min-h-full">{children}</body>
    </html>
  );
}
