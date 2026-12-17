import type { Metadata } from "next";

import { NotFoundView } from "./_components/not-found-view";

export const metadata: Metadata = {
  title: "404 · Lucky Draw",
};

export default function NotFound() {
  return <NotFoundView />;
}
