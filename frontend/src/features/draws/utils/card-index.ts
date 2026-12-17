import { twoDigits } from "@/lib/format";

// The number printed on a card: its place in the round, two digits at least (board base + position + 1).
export const cardIndex = (base: number, position: number) => twoDigits(base + position + 1);
