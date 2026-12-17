import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// false on the server and while React hydrates, true after. Lets a component render what the server rendered
// first, then client-only data (a query another component already filled) without a hydration mismatch.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
