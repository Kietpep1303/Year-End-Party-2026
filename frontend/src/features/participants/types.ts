// GetListOfParticipantsRequestDto
export type ParticipantListParams = {
  page?: number;
  limit?: number;
  // Matches the code, the name or the department.
  search?: string;
  isActive?: "true" | "false" | "all";
  sortBy?: "code" | "name" | "department" | "isActive" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
};

// ParticipantResponseDto. A participant left out of the last roster is inactive (kept, never drawn).
export type Participant = {
  id: string;
  // The employee ID the cards roll to.
  code: string;
  name: string;
  // "" when not known.
  department: string;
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
  reason: "CodeTooLong" | "CodeCharacters" | "NameTooLong" | "DepartmentTooLong";
};

// The errorDetails of PARTICIPANT_ROSTER_INVALID.
export type RosterErrorDetails = {
  total: number;
  lines: RosterLineError[];
};
