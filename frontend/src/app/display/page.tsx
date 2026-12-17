import type { Metadata } from "next";

import { DrawDisplay } from "@/features/draws/components/display/draw-display";

export const metadata: Metadata = {
  title: "Lucky Draw · Display",
};

// /display: the big screen, fullscreen on the projector (F11), no app chrome.
export default function DisplayPage() {
  return <DrawDisplay />;
}
