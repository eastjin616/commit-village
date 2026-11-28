import { describe, expect, it } from 'vitest';
import { avatarRowLabel, moveAvatarRow } from './avatar-creator';
import { defaultAvatar } from '../game/avatar';

describe('avatar creator navigation', () => {
  it('wraps row selection', () => {
    expect(moveAvatarRow(0, -1)).toBe(8);
    expect(moveAvatarRow(8, 1)).toBe(0);
  });
  it('describes the current option in Korean', () => {
    expect(avatarRowLabel(defaultAvatar, 'hair')).toBe('짧은 단발');
  });
});

describe('avatar preview rotation', () => {
  it('faces the preview camera and follows the drag direction', async () => {
    const { previewFrontAngle, dragRotation } = await import(
      './avatar-creator'
    );
    expect(previewFrontAngle(0, 4)).toBe(0);
    expect(previewFrontAngle(3, 4)).toBeCloseTo(Math.atan2(3, 4));
    expect(dragRotation(0, 100)).toBeGreaterThan(0);
    expect(dragRotation(0, -100)).toBeLessThan(0);
  });
  it('lets the spin settle after release', async () => {
    const { decaySpin } = await import('./avatar-creator');
    let spin = 0.1;
    for (let i = 0; i < 200; i++) spin = decaySpin(spin);
    expect(spin).toBe(0);
  });
});
