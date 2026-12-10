/**
 * How far to slide a pop-up sideways so that it stays inside the screen, with a small margin on each side.
 * Positive moves it right, negative left, 0 when it already fits.
 */
export function fitOffset(
  left: number,
  right: number,
  viewportWidth: number,
  margin = 8,
): number {
  if (right - left > viewportWidth - 2 * margin) return margin - left;
  if (left < margin) return margin - left;
  if (right > viewportWidth - margin) return viewportWidth - margin - right;
  return 0;
}

/** Keeps a pop-up menu inside the screen, whatever the text size or where its button wrapped to. */
export function keepOnScreen(panel: HTMLElement): void {
  panel.style.translate = "";
  const { left, right } = panel.getBoundingClientRect();
  const dx = fitOffset(left, right, document.documentElement.clientWidth);
  if (dx) panel.style.translate = `${Math.round(dx)}px 0`;
}
