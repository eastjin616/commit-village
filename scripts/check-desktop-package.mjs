import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
const archive = 'dist/mac-arm64/commit-village.app/Contents/Resources/app.asar';
const files = execFileSync('node_modules/.bin/asar', ['list', archive], {
  encoding: 'utf8',
});
if (files.split('\n').some((file) => file.endsWith('/village-events.json'))) {
  throw new Error('개인 village-events.json이 앱 번들에 포함되었습니다.');
}
console.log('앱 ASAR에 village-events.json이 없습니다.');

function filesIn(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}
for (const file of filesIn('public/models/kaykit')) {
  const packaged = `/out/renderer/${file.slice('public/'.length)}`;
  if (!files.split('\n').includes(packaged)) {
    throw new Error(`모델 파일이 앱 번들에 없습니다: ${packaged}`);
  }
}
console.log('KayKit 모델과 의존 파일이 앱 ASAR에 포함되었습니다.');
