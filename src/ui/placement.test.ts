import { describe, expect, it } from 'vitest';
import { placementVisibility } from './placement';

describe('placementVisibility', () => {
  it('hides the controls hint and shows the guide during placement', () => {
    expect(placementVisibility(true)).toEqual({
      hintHidden: true,
      guideHidden: false,
    });
  });

  it('restores the controls hint and hides the guide after placement ends', () => {
    expect(placementVisibility(false)).toEqual({
      hintHidden: false,
      guideHidden: true,
    });
  });
});
