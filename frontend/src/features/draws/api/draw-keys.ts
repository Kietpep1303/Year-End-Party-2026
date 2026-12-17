export const drawKeys = {
  all: ["draws"] as const,
  live: () => [...drawKeys.all, "live"] as const,
};
