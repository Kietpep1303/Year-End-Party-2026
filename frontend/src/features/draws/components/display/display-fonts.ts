import { Barlow_Condensed, Be_Vietnam_Pro, Lilita_One } from "next/font/google";

// The faces of the event design, for the big screen only (the control panel keeps its own): Barlow Condensed for the codes, Be
// Vietnam Pro for the names and the show's prize title (it has every Vietnamese letter), Lilita One for LUCKY DRAW (the show's
// letters and the header's).
export const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  style: ["normal", "italic"],
});

export const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});

export const lilitaOne = Lilita_One({
  variable: "--font-lilita-one",
  subsets: ["latin"],
  weight: "400",
});
