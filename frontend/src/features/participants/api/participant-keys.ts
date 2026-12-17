import type { ParticipantListParams } from "../types";

export const participantKeys = {
  all: ["participants"] as const,
  lists: () => [...participantKeys.all, "list"] as const,
  list: (params: ParticipantListParams) => [...participantKeys.lists(), params] as const,
};
