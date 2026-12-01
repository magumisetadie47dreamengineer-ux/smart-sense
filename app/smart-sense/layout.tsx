import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Smart-Sense · Permeable roadways",
  description:
    "Laboratory console for a sensor-guided clogging control system on permeable pavement: moisture, pressure, infiltration and localised air flushing.",
};

export default function SmartSenseLayout({ children }: { children: React.ReactNode }) {
  return children;
}
