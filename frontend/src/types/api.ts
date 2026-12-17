// Backend shapes shared by more than one feature. A shape used by one feature only lives in that feature's types.ts.

// Envelope of every paginated list endpoint (GetListOf...ResponseDto).
export type Paginated<T> = {
  page: number;
  limit: number;
  total: number;
  data: T[];
};

// backend PrizeTier, from the top.
export type PrizeTier = "Special" | "First" | "Second" | "Third" | "Fourth" | "Consolation";

export const PRIZE_TIERS = ["Special", "First", "Second", "Third", "Fourth", "Consolation"] as const satisfies readonly PrizeTier[];

// The mark of each tier on its key and its row (as on the big screen's prize plate).
export const PRIZE_TIER_MARKS: Record<PrizeTier, string> = { Special: "★", First: "01", Second: "02", Third: "03", Fourth: "04", Consolation: "✦" };

// Mirrors backend PrizeResponseDto.
export type Prize = {
  tier: PrizeTier;
  // What the operator typed; "" when the tier keeps its default name.
  name: string;
  // The name the display shows: `name`, or the tier's default ("Special Prize").
  displayName: string;
  updatedAt: string;
};

// backend NameStyle: how a winner's name comes in on a card. Mix takes Rise, Type, Flip and Stamp in turn.
export type NameStyle = "Stamp" | "Rise" | "Type" | "Flip" | "Mix";

export const NAME_STYLES = ["Stamp", "Rise", "Type", "Flip", "Mix"] as const satisfies readonly NameStyle[];

// backend BackgroundColor: the display's background, the event's red or steel grey.
export type BackgroundColor = "Red" | "Steel";

export const BACKGROUND_COLORS = ["Red", "Steel"] as const satisfies readonly BackgroundColor[];

// Mirrors backend SettingsResponseDto.
export type DrawSettings = {
  winnersPerBoard: number;
  minNumber: number;
  maxNumber: number;
  noRepeat: boolean;
  firePerSecond: number;
  nameDelaySeconds: number;
  nameStyle: NameStyle;
  backgroundColor: BackgroundColor;
  darknessPercent: number;
  sound: boolean;
  fireworks: boolean;
  updatedAt: string;
};
