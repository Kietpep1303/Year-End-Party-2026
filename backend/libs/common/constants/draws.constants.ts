// A board holds up to 50 cards, 5 per row (the display's layout).
export const BOARD_CELLS_MAX = 50;

// At most this many cards are cancelled and rolled again at once (the display lays them out in the middle in two rows).
export const REROLL_CELLS_MAX = 8;

// The control screen beats every 250 ms while the fire key is held. With no beat for this long (the control screen closed, the
// network dropped) firing stops by itself.
export const HOLD_BEAT_TIMEOUT_MS = 900;

// A board that comes in (new board, board shown again) is wiped in by a line of light for 1.5 s on the display; no card is fired
// before it is in place.
export const BOARD_WIPE_MS = 1700;
