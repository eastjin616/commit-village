const actions: Record<string, string> = {
  KeyW: 'w',
  KeyA: 'a',
  KeyS: 's',
  KeyD: 'd',
  ArrowUp: 'arrowup',
  ArrowDown: 'arrowdown',
  ArrowLeft: 'arrowleft',
  ArrowRight: 'arrowright',
  KeyE: 'e',
  KeyT: 't',
  KeyB: 'b',
  KeyC: 'c',
  KeyG: 'g',
  KeyH: 'h',
  KeyM: 'm',
  KeyR: 'r',
  Space: 'space',
  Escape: 'escape',
  Enter: 'enter',
  Tab: 'tab',
  Equal: 'zoomIn',
  Minus: 'zoomOut',
  Digit0: 'zoomReset',
  Digit1: '1',
  Digit2: '2',
  Digit3: '3',
  Digit4: '4',
  Digit5: '5',
  Digit6: '6',
  Digit7: '7',
  Digit8: '8',
  Digit9: '9',
};
export function gameKey(
  event: Pick<KeyboardEvent, 'code' | 'key' | 'isComposing'>,
): string | undefined {
  return actions[event.code];
}
export function clampZoom(value: number): number {
  return Number.isFinite(value) ? Math.max(0.6, Math.min(1.8, value)) : 1;
}
export function zoomPercent(value: number): number {
  return Math.round(100 / value);
}
export function zoomFromDelta(value: number, delta: number): number {
  return clampZoom(value * Math.exp(delta * 0.001));
}

export function wheelZoomDelta(delta: number, pinch: boolean): number {
  return pinch ? delta * 10 : Math.max(-100, Math.min(100, delta));
}
