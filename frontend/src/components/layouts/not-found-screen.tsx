import type { ReactNode } from "react";

import { MilwaukeeLogo } from "@/components/brand/milwaukee-logo";
import { cn } from "@/lib/utils";

type NotFoundScreenProps = {
  title: string;
  description: string;
  // The buttons under the text (one primary action, as a rule).
  actions: ReactNode;
  // Top right of the card, across from the logo (a language switcher).
  corner?: ReactNode;
  className?: string;
};

// Full-page 404: a white card framed in Milwaukee red, the logo and a corner control on top, a broken drill (404 on its battery)
// on the left and the text with its action on the right. Knows nothing of routing: the page passes text and buttons.
export function NotFoundScreen({ title, description, actions, corner, className }: NotFoundScreenProps) {
  return (
    <div className={cn("flex min-h-svh w-full flex-1 flex-col bg-primary p-4 xl:p-8", className)}>
      <div className="flex flex-1 flex-col rounded-3xl bg-card shadow-xs">
        <header className="flex items-center justify-between gap-4 px-6 pt-6 xl:px-8">
          <MilwaukeeLogo className="h-7" />
          {corner}
        </header>

        <main className="grid flex-1 place-items-center px-6 py-12 xl:px-8">
          <div className="grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1.15fr_1fr] md:gap-16">
            <div aria-hidden className="not-found-float relative mx-auto w-full max-w-md select-none xl:max-w-lg">
              {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG, nothing for next/image to do */}
              <img src="/illustrations/broken-drill-404.svg" alt="" draggable={false} className="w-full" />
              <MilwaukeeLogo className="not-found-drill-logo" />
              {/* The battery's gauge. Real text rather than part of the SVG (an <img> cannot use the page's fonts), so
                  it is set in IBM Plex Mono like every number in the app. */}
              <span className="not-found-lcd flex items-center justify-center font-mono text-2xl font-medium tracking-widest xl:text-3xl">
                404
              </span>
            </div>
            <div className="flex min-w-0 flex-col items-start gap-4">
              <h1 className="text-6xl font-semibold tracking-tighter text-foreground xl:text-7xl">{title}</h1>
              <p className="max-w-sm text-2xl/snug tracking-tight text-balance text-muted-foreground">
                {description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">{actions}</div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
