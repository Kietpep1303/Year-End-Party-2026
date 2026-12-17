export const prizeKeys = {
  all: ["prizes"] as const,
  list: () => [...prizeKeys.all, "list"] as const,
};
