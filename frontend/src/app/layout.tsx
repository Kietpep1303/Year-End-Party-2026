import type { Metadata } from "next";
import { JetBrains_Mono, Lexend } from "next/font/google";

import { Providers } from "./providers";
import "./globals.css";

// The console's type: Lexend for text, JetBrains Mono only for codes. The big screen has its own faces
// (features/draws/components/display/display-fonts.ts).
const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "Lucky Draw",
  description: "The lucky draw screen and its control panel.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${lexend.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
