export const avatarOptions = {
  skin: [
    { id: 'peach', name: '살구빛', color: '#F5CBAF' },
    { id: 'cream', name: '크림빛', color: '#F8DEC7' },
    { id: 'honey', name: '꿀빛', color: '#DCA879' },
    { id: 'chestnut', name: '밤빛', color: '#AE7655' },
    { id: 'cocoa', name: '코코아빛', color: '#80513D' },
  ],
  face: [
    { id: 'round', name: '동그란 눈' },
    { id: 'smile', name: '웃는 눈' },
    { id: 'sleepy', name: '졸린 눈' },
    { id: 'sparkle', name: '반짝 눈' },
  ],
  hair: [
    { id: 'bob', name: '짧은 단발' },
    { id: 'curly', name: '곱슬머리' },
    { id: 'ponytail', name: '포니테일' },
    { id: 'pigtails', name: '양갈래' },
    { id: 'spiky', name: '삐침 머리' },
    { id: 'long', name: '긴 생머리' },
  ],
  hairColor: [
    { id: 'ink', name: '먹빛', color: '#393238' },
    { id: 'chestnut', name: '밤색', color: '#755041' },
    { id: 'brown', name: '갈색', color: '#A56F4E' },
    { id: 'gold', name: '금빛', color: '#D7AA61' },
    { id: 'silver', name: '은빛', color: '#C8C3BD' },
    { id: 'rose', name: '장밋빛', color: '#D78D9E' },
    { id: 'blue', name: '푸른빛', color: '#7397AF' },
    { id: 'plum', name: '자두빛', color: '#826A86' },
  ],
  top: [
    { id: 'tee', name: '티셔츠' },
    { id: 'hoodie', name: '후드' },
    { id: 'overalls', name: '멜빵 작업복' },
    { id: 'vest', name: '니트 조끼' },
    { id: 'cape', name: '망토' },
  ],
  bottom: [
    { id: 'shorts', name: '반바지' },
    { id: 'pants', name: '긴바지' },
    { id: 'skirt', name: '치마' },
  ],
  outfitColor: [
    { id: 'coral', name: '산호', color: '#E4775B' },
    { id: 'pink', name: '분홍', color: '#F7A8B8' },
    { id: 'blue', name: '하늘', color: '#9CC8F0' },
    { id: 'green', name: '새싹', color: '#C6E6A4' },
    { id: 'yellow', name: '햇살', color: '#FFE38A' },
    { id: 'cream', name: '우유', color: '#F4E5C9' },
    { id: 'purple', name: '라벤더', color: '#B7A5CF' },
    { id: 'brown', name: '나무', color: '#94674E' },
  ],
  shoes: [
    { id: 'sneakers', name: '운동화' },
    { id: 'boots', name: '부츠' },
    { id: 'slippers', name: '단화' },
  ],
  accessory: [
    { id: 'none', name: '없음' },
    { id: 'beanie', name: '비니' },
    { id: 'glasses', name: '안경' },
    { id: 'headphones', name: '헤드폰' },
  ],
} satisfies Record<string, { id: string; name: string; color?: string }[]>;

export type Avatar = { [K in keyof typeof avatarOptions]: string };
export type AvatarKey = keyof Avatar;
export const defaultAvatar: Avatar = {
  skin: 'peach',
  face: 'round',
  hair: 'bob',
  hairColor: 'ink',
  top: 'tee',
  bottom: 'shorts',
  outfitColor: 'coral',
  shoes: 'sneakers',
  accessory: 'none',
};
export const avatarKeys = Object.keys(avatarOptions) as AvatarKey[];

export function validateAvatar(raw: unknown): Avatar {
  const source = typeof raw === 'object' && raw !== null ? raw : {};
  const result = { ...defaultAvatar };
  for (const key of avatarKeys) {
    const value =
      key in source ? source[key as keyof typeof source] : undefined;
    if (
      typeof value === 'string' &&
      avatarOptions[key].some((option) => option.id === value)
    )
      result[key] = value;
  }
  return result;
}
export function cycleOption(
  avatar: Avatar,
  key: AvatarKey,
  dir: number,
): Avatar {
  const options = avatarOptions[key];
  const index = options.findIndex((option) => option.id === avatar[key]);
  const next = (index + Math.sign(dir) + options.length) % options.length;
  return { ...avatar, [key]: options[next]?.id ?? defaultAvatar[key] };
}
export function randomAvatar(rand: () => number = Math.random): Avatar {
  const result = { ...defaultAvatar };
  for (const key of avatarKeys) {
    const options = avatarOptions[key];
    result[key] =
      options[
        Math.min(
          options.length - 1,
          Math.max(0, Math.floor(rand() * options.length)),
        )
      ]?.id ?? defaultAvatar[key];
  }
  return result;
}
