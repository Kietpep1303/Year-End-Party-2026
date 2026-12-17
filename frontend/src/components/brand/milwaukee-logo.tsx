import { cn } from "@/lib/utils";

// Official Milwaukee logo (red wordmark + bolt) from public/milwaukee-logo.png.
// Height is in rem so it scales with the root font size.
export function MilwaukeeLogo({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/milwaukee-logo.png"
      alt="Milwaukee"
      className={cn("h-6 w-auto select-none", className)}
    />
  );
}
