export function shouldHideOnClose(quitting: boolean): boolean {
  return !quitting;
}
export function createNotification(
  island: string,
  keywords: string[],
): { title: string; body: string } | null {
  if (keywords.length === 0) return null;
  const suffix = keywords.length > 1 ? ` 외 ${keywords.length - 1}개` : '';
  return {
    title: `${island} 섬에 새 소문이 왔어`,
    body: `모모가 새 소문을 들었어: ${keywords[0]}${suffix}`,
  };
}
