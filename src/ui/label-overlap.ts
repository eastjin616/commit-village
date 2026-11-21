export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function overlapsFixedUi(
  label: Rect,
  fixedUi: readonly Rect[],
): boolean {
  return fixedUi.some(
    (ui) =>
      ui.left < ui.right &&
      ui.top < ui.bottom &&
      label.left < ui.right &&
      label.right > ui.left &&
      label.top < ui.bottom &&
      label.bottom > ui.top,
  );
}
