const CODE_TO_ACTION: Record<string, string> = {
  KeyW: "w",
  KeyA: "a",
  KeyS: "s",
  KeyD: "d",
  KeyQ: "q",
  KeyE: "e",
  ArrowUp: "w",
  ArrowDown: "s",
  ArrowLeft: "q",
  ArrowRight: "e",
  Space: " ",
  ShiftLeft: "shift",
  ShiftRight: "shift",
};

const KEY_FALLBACK: Record<string, string> = {
  w: "w",
  a: "a",
  s: "s",
  d: "d",
  q: "q",
  e: "e",
  ц: "w",
  ф: "a",
  ы: "s",
  в: "d",
  й: "q",
  у: "e",
  " ": " ",
  shift: "shift",
};

export function actionFromEvent(e: KeyboardEvent): string | null {
  if (CODE_TO_ACTION[e.code]) return CODE_TO_ACTION[e.code];
  const key = e.key.toLowerCase();
  return KEY_FALLBACK[key] ?? null;
}
