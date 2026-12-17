// GetListOfParticipantsRequestDto
export type ParticipantListParams = {
  page?: number;
  limit?: number;
  // Matches the code or the name.
  search?: string;
  isActive?: "true" | "false" | "all";
  sortBy?: "code" | "name" | "isActive" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
};

// ParticipantResponseDto. A participant left out of the last roster is inactive (kept, never drawn).
export type Participant = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

// ReplaceParticipantsResponseDto
export type ReplaceParticipantsResult = {
  active: number;
  created: number;
  updated: number;
  deactivated: number;
  // Codes that came more than once: the last line of each won.
  duplicateCodes: string[];
};

// The errorDetails of PARTICIPANT_ROSTER_INVALID: the first lines that could not be read.
export type RosterLineError = {
  line: number;
  text: string;
  reason: "CodeTooLong" | "CodeCharacters" | "NameTooLong";
};

// The errorDetails of PARTICIPANT_ROSTER_INVALID.
export type RosterErrorDetails = {
  total: number;
  lines: RosterLineError[];
};
