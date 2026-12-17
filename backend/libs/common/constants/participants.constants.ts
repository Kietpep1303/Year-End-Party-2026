// A code is shown on the card as one reel per character, and a card has room for 8 reels.
export const PARTICIPANT_CODE_MAX_LENGTH = 8;
export const PARTICIPANT_NAME_MAX_LENGTH = 120;
export const PARTICIPANT_DEPARTMENT_MAX_LENGTH = 120;

// The cards have a reel for 0-9, A-Z, "-" and "#"; a code with any other character could not be shown.
export const PARTICIPANT_CODE_PATTERN = /^[0-9A-Z#-]+$/;

// The roster is sent as text: one participant per line ("1001 - Nguyễn Văn A", "1001<TAB>Nguyễn Văn A", or a CSV row).
export const ROSTER_TEXT_MAX_LENGTH = 2_000_000;

// The page size of GET /participants (the frontend loads every page to fill the roster editor).
export const PARTICIPANTS_PAGE_MAX = 1000;
