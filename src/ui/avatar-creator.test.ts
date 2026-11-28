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
