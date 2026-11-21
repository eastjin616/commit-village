export function placementVisibility(active: boolean): {
  hintHidden: boolean;
  guideHidden: boolean;
} {
  return { hintHidden: active, guideHidden: !active };
}
