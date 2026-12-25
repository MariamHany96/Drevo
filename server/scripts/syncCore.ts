/** Keeps the mobile copy of the shared rules identical to src/core. `--check` only reports differences. */
import fs from 'node:fs';
import path from 'node:path';

const FROM = 'src/core', TO = 'apps/mobile/src/core';
const DIRS = ['api', 'booking', 'client', 'validation', 'types', 'utils', 'data'];
/** Each app has its own version of these. */
const MOBILE_ONLY = new Set(['utils/mediaType.ts', 'api/apiBase.ts']);
const check = process.argv.includes('--check');
const toMobile = (s: string) => s.replace(/(from\s+['"]\.{1,2}\/[^'"]+)\.ts(['"])/g, '$1$2').replace(/from\s+['"]@core\/([^'"]+)['"]/g, "from '../$1'");
let different = 0;
for (const dir of DIRS) {
  for (const f of fs.readdirSync(path.join(FROM, dir)).filter((x) => x.endsWith('.ts'))) {
    if (MOBILE_ONLY.has(`${dir}/${f}`)) continue;
    const want = toMobile(fs.readFileSync(path.join(FROM, dir, f), 'utf8').replace(/\r\n/g, '\n'));
    const target = path.join(TO, dir, f);
    const have = fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : '';
    if (want === have) continue;
    different++;
    console.log(`${check ? 'different' : 'updated'}: ${target}`);
    if (!check) { fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, want); }
  }
}
if (check && different) { console.error('Run "npm run core:sync".'); process.exit(1); }
if (!different) console.log('Shared code is in step.');
