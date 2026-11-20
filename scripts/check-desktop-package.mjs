import { execFileSync } from 'node:child_process';
const archive = 'dist/mac-arm64/commit-village.app/Contents/Resources/app.asar';
const files = execFileSync('node_modules/.bin/asar', ['list', archive], {
  encoding: 'utf8',
});
if (files.split('\n').some((file) => file.endsWith('/village-events.json'))) {
  throw new Error('개인 village-events.json이 앱 번들에 포함되었습니다.');
}
console.log('앱 ASAR에 village-events.json이 없습니다.');
