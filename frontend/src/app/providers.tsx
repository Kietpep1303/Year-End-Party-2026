"use client";

import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";

import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/lib/i18n/i18n-provider";
import { makeQueryClient } from "@/lib/react-query";

// App-wide client providers. Mounted once by the root layout.
export function Providers({ children }: { children: ReactNode }) {
  // One client per browser tab, kept in state so it survives re-renders.
  const [queryClient] = useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        {children}
        <Toaster position="top-center" />
      </I18nProvider>
    </QueryClientProvider>
  );
}
