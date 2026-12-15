export type Direction = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
export type FocusPoint = { x: number; y: number };
export function directionalIndex(from: FocusPoint, points: FocusPoint[], direction: Direction): number {
  let result = -1;
  let best = Infinity;
  points.forEach((point, index) => {
    const dx = point.x - from.x, dy = point.y - from.y;
    const forward = direction === "ArrowRight" ? dx : direction === "ArrowLeft" ? -dx : direction === "ArrowDown" ? dy : -dy;
    if (forward <= 1) return;
    const cross = direction === "ArrowLeft" || direction === "ArrowRight" ? Math.abs(dy) : Math.abs(dx);
    const score = forward + cross * 3;
    if (score < best) { best = score; result = index; }
  });
  return result;
}
export function moveTvFocus(root: HTMLElement, direction: Direction): boolean {
  const active = root.ownerDocument.activeElement;
  const candidates = Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]'))
    .filter(element => element !== active && !element.closest('[inert], [aria-hidden="true"]') && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");
  if (!candidates.length) return false;
  const rect = (active && root.contains(active) ? active : root).getBoundingClientRect();
  const index = active === root || !root.contains(active) ? 0 : directionalIndex({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }, candidates.map(element => {
    const box = element.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }), direction);
  const next = candidates[index];
  if (!next) return false;
  next.focus(); next.scrollIntoView({ block: "nearest", inline: "nearest" });
  return true;
}
