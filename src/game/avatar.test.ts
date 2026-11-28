import { describe, expect, it } from 'vitest';
import {
  avatarOptions,
  cycleOption,
  defaultAvatar,
  randomAvatar,
  validateAvatar,
} from './avatar';

describe('avatar choices', () => {
  it('replaces missing and invalid values independently', () => {
    expect(
      validateAvatar({ ...defaultAvatar, skin: 'invalid', hair: 'curly' }),
    ).toEqual({ ...defaultAvatar, hair: 'curly' });
    expect(validateAvatar(null)).toEqual(defaultAvatar);
  });
  it('wraps choices in either direction without mutating the avatar', () => {
    expect(cycleOption(defaultAvatar, 'hair', -1).hair).toBe(
      avatarOptions.hair.at(-1)?.id,
    );
    expect(defaultAvatar.hair).toBe(avatarOptions.hair[0]?.id);
  });
  it('uses the injected random source for each choice', () => {
    const avatar = randomAvatar(() => 0.999);
    for (const key of Object.keys(
      avatarOptions,
    ) as (keyof typeof avatarOptions)[]) {
      expect(avatar[key]).toBe(avatarOptions[key].at(-1)?.id);
    }
  });
});
