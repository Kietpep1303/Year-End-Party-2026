import type { CSSProperties } from "react";

import { MilwaukeeLogo } from "@/components/brand/milwaukee-logo";
import { cn } from "@/lib/utils";
import type { PrizeTier } from "@/types/api";

// Where the little four-point stars twinkle: [left, top, size, delay, duration?] in px and s.
type Spark = [number, number, number, number, number?];

const TITLE_SPARKS: Spark[] = [[-26, 2, 18, 0], [118, -14, 13, 0.7], [232, 62, 15, 1.3], [356, -10, 17, 0.4], [446, 54, 12, 1.9], [60, 70, 11, 2.2]];
const TAB_SPARKS: Spark[] = [
  [10, 40, 16, 0.2, 1.8], [26, 92, 13, 1.1, 2], [96, 118, 15, 0.6, 1.7], [196, 120, 12, 1.5, 2.1], [300, 117, 17, 0.1, 1.9],
  [412, 120, 12, 0.9, 1.6], [522, 118, 15, 1.4, 2], [598, 90, 13, 0.4, 1.8], [614, 36, 16, 1.2, 2.2],
];
const PLATE_SPARKS: Spark[] = [[470, 12, 14, 0.3], [540, 62, 11, 1.4], [120, 70, 12, 2], [150, 18, 13, 0.9, 2.2], [392, 20, 15, 1.7, 2.2]];

// How each tier marks its plate: a star for the special prize, the number for the next four, a cup for consolation.
const TIER_MARK: Record<PrizeTier, string | "star" | "cup"> = { Special: "star", First: "1", Second: "2", Third: "3", Fourth: "4", Consolation: "cup" };

const WORDS = ["LUCKY", "DRAW"];
// A prize name longer than this is set smaller, to fit the plate ("NỒI CƠM ĐIỆN KANGAROO").
const LONG_NAME = 16;

// The letters hop one after another, with a beat between the words.
const hopDelay = (word: number, letter: number): CSSProperties => ({
  animationDelay: `${((word === 0 ? letter : WORDS[0].length + 1 + letter) * 0.09).toFixed(2)}s`,
});

function Sparks({ sparks }: { sparks: Spark[] }) {
  return sparks.map(([left, top, size, delay, duration], index) => (
    <span
      key={index}
      aria-hidden
      className="ld-spark"
      style={{ left, top, width: size, height: size, animationDelay: `${delay}s`, animationDuration: duration ? `${duration}s` : undefined }}
    >
      <svg viewBox="0 0 24 24" width="100%" height="100%">
        <path className="ld-spark-star" d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" />
      </svg>
    </span>
  ));
}

function TierMark({ tier }: { tier: PrizeTier }) {
  const mark = TIER_MARK[tier];
  if (mark === "star") {
    return (
      <svg className="ld-star ld-mark" width="28" height="28" viewBox="0 0 24 24" aria-hidden>
        <path d="M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9l7.1-.6z" />
      </svg>
    );
  }
  if (mark === "cup") {
    return (
      <svg className="ld-mark" width="26" height="26" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M8 21h8" />
        <path d="M12 17v4" />
        <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
        <path d="M17 5h3v2a3 3 0 0 1-3 3" />
        <path d="M7 5H4v2a3 3 0 0 0 3 3" />
      </svg>
    );
  }
  return <span className="ld-mark pr-[3px] font-condensed text-[36px] leading-none font-black italic">{mark}</span>;
}

type DisplayHeaderProps = {
  visible: boolean;
  tier: PrizeTier;
  prizeName: string;
};

// The band over the board: the Milwaukee logo on red at the left, LUCKY DRAW on a black tab in the middle, the prize plate
// at the right in the colours of its tier. It slides in and out (ld-hdr in/out in globals.css); the plate's light pass is
// driven by the scene (--bx on .ld-shine).
export function DisplayHeader({ visible, tier, prizeName }: DisplayHeaderProps) {
  return (
    <header className={cn("ld-hdr absolute top-0 left-0 h-[164px] w-[1920px] overflow-hidden", visible ? "in" : "out")}>
      <div aria-hidden className="ld-band ld-hatch absolute top-0 left-0 h-[100px] w-[1920px]" />
      <div className="ld-red absolute top-0 left-0 h-[100px] w-[600px]">
        <div className="ld-red-band flex size-full items-center justify-center pr-10">
          <MilwaukeeLogo className="ld-logo h-[75px] w-[206px] object-contain" />
        </div>
      </div>

      <div className={cn("ld-tag absolute top-0 left-[1320px] h-[104px] w-[600px]", `ld-tier-${tier.toLowerCase()}`)}>
        <div aria-hidden className="ld-tag-rim absolute inset-0" />
        <div className="ld-tag-plate absolute top-0 left-0 flex h-[100px] w-[600px] items-center pr-11 pl-[66px]">
          <div aria-hidden className="ld-shine" />
          {tier === "Special" && <Sparks sparks={PLATE_SPARKS} />}
          <div className="ld-in relative flex min-w-0 items-center gap-[18px]">
            <div aria-hidden className="ld-ring relative size-[60px] flex-none rounded-full p-1">
              <div className="ld-ring-inner flex size-[52px] items-center justify-center rounded-full">
                <TierMark tier={tier} />
              </div>
            </div>
            <div className={cn("ld-name relative max-w-full truncate leading-[1.05] font-black uppercase italic", prizeName.length > LONG_NAME ? "text-[28px]" : "text-[36px]")}>{prizeName}</div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute top-0 left-0 flex w-[1920px] justify-center">
        <div className="ld-tab relative h-[132px] w-[640px]">
          <div aria-hidden className="ld-tab-edge absolute inset-0" />
          <div aria-hidden className="ld-tab-face absolute inset-0" />
          <div className="absolute top-0 left-0 flex h-[127px] w-full items-center justify-center">
            <div className="relative">
              <h1 aria-label={WORDS.join(" ")} className="m-0 flex gap-[0.22em] font-rounded text-[78px] leading-[0.9] font-normal tracking-[0.01em]">
                {WORDS.map((word, w) => (
                  <span key={word} aria-hidden className={cn("ld-word", w === 0 ? "ld-t1" : "ld-t2")}>
                    {Array.from(word).map((char, i) => (
                      <span key={i} className="ld-ch" style={hopDelay(w, i)}>
                        {char}
                      </span>
                    ))}
                  </span>
                ))}
              </h1>
              <Sparks sparks={TITLE_SPARKS} />
            </div>
          </div>
          <Sparks sparks={TAB_SPARKS} />
        </div>
      </div>
    </header>
  );
}
