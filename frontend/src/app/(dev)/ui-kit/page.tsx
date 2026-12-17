import { notFound } from "next/navigation";

import { UiShowcase } from "./_components/ui-showcase";

// Dev-only gallery of the shadcn primitives in src/components/ui. Returns 404 in production.
export default function UiKitPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return <UiShowcase />;
}
