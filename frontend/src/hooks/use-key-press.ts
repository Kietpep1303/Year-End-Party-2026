import { useEffect, useEffectEvent } from "react";

// A key meant for a field, or Space and Enter on a focused button (they press it), is not a shortcut.
export function isTypingTarget(event: KeyboardEvent) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return true;
  return target.tagName === "BUTTON" && (event.key === " " || event.key === "Enter");
}

// Runs onPress when one of `keys` (KeyboardEvent.key, letters in either case) goes down anywhere on the page, unless typing in a
// field, held down (repeat) or with Ctrl, Alt or Meta.
export function useKeyPress(keys: readonly string[], onPress: (event: KeyboardEvent) => void, enabled = true) {
  const press = useEffectEvent(onPress);
  const keyList = keys.join("\n");

  useEffect(() => {
    if (!enabled) return;
    const wanted = new Set(keyList.split("\n").map((key) => key.toLowerCase()));
    const onKeyDown = (event: KeyboardEvent) => {
      if (!wanted.has(event.key.toLowerCase()) || event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event)) return;
      event.preventDefault();
      press(event);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keyList, enabled]);
}
