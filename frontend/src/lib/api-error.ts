import { translate, type MessageKey } from "@/lib/i18n/translate";

// Error thrown by apiFetch for every non-2xx response. Mirrors the payload of the backend's
// CustomExceptionFilter: { status, errorCode, message, errorDetails }.

// Codes the frontend branches on. The full list is backend libs/common/enums/errorCode.enum.ts;
// add a code here only when some UI needs to react to it.
export const ErrorCode = {
  PARTICIPANT_ROSTER_INVALID: 1001,
  PARTICIPANT_NOT_FOUND: 1002,
  PARTICIPANT_CODE_EXISTS: 1003,
  SETTINGS_NUMBER_RANGE_INVALID: 1201,
  DRAW_BOARD_NOT_FOUND: 1301,
  DRAW_BOARD_HIDDEN: 1302,
  DRAW_REROLL_IN_PROGRESS: 1303,
  DRAW_REROLL_PHASE_INVALID: 1304,
  DRAW_CELL_NOT_REVEALED: 1305,
  DRAW_NOT_ENOUGH_PARTICIPANTS: 1306,
  DRAW_CELL_NOT_FOUND: 1307,
  DRAW_SHOW_RUNNING: 1308,
  DTO_VALIDATION_ERROR: 8001,
  HTTP_EXCEPTION: 9901,
  UNKNOWN_ERROR: 9999,
} as const;

export type ApiErrorPayload = {
  status: number;
  errorCode: number;
  message: string;
  errorDetails: unknown;
};

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode: number;
  readonly errorDetails: unknown;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiError";
    this.status = payload.status;
    this.errorCode = payload.errorCode;
    this.errorDetails = payload.errorDetails;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

// Backend codes with a message of our own, in the language shown. Any other code shows the backend's message, which
// is in English.
const ERROR_MESSAGES: Partial<Record<number, MessageKey>> = {
  [ErrorCode.PARTICIPANT_ROSTER_INVALID]: "errors.rosterInvalid",
  [ErrorCode.PARTICIPANT_NOT_FOUND]: "errors.participantNotFound",
  [ErrorCode.PARTICIPANT_CODE_EXISTS]: "errors.participantCodeExists",
  [ErrorCode.SETTINGS_NUMBER_RANGE_INVALID]: "errors.numberRangeInvalid",
  [ErrorCode.DRAW_BOARD_NOT_FOUND]: "errors.boardNotFound",
  [ErrorCode.DRAW_BOARD_HIDDEN]: "errors.boardHidden",
  [ErrorCode.DRAW_REROLL_IN_PROGRESS]: "errors.rerollInProgress",
  [ErrorCode.DRAW_REROLL_PHASE_INVALID]: "errors.rerollPhaseInvalid",
  [ErrorCode.DRAW_CELL_NOT_REVEALED]: "errors.cellNotRevealed",
  [ErrorCode.DRAW_NOT_ENOUGH_PARTICIPANTS]: "errors.notEnoughParticipants",
  [ErrorCode.DRAW_CELL_NOT_FOUND]: "errors.cellNotFound",
  [ErrorCode.DRAW_SHOW_RUNNING]: "errors.showRunning",
  [ErrorCode.DTO_VALIDATION_ERROR]: "errors.validation",
};

// A message that is safe to show to the user for any thrown value.
export function getErrorMessage(error: unknown): string {
  const known = isApiError(error) ? ERROR_MESSAGES[error.errorCode] : undefined;
  if (known) return translate(known);
  // fetch() itself failed: offline, or the server is down.
  if (error instanceof TypeError) return translate("errors.network");
  if (error instanceof Error && error.message) return error.message;
  return translate("errors.generic");
}
