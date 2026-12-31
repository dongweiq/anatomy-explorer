import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const packages = ['react', 'react-dom', 'scheduler', 'three', 'lucide-react', 'open-anatomy-3d'];
const sections = ['THIRD-PARTY SOFTWARE NOTICES\n\nGenerated from installed production dependency license files.\nModels and catalogs have separate Creative Commons terms. See DATA_LICENSES.md.'];
for (const name of packages) {
  const pkg = JSON.parse(await read('node_modules/' + name + '/package.json'));
  sections.push(name + '@' + pkg.version + '\n\n' + (await read('node_modules/' + name + '/LICENSE')).trim());
}
const decoder = await read('node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');
assert(decoder.includes('Copyright (C) 2016-2025, by Arseny Kapoulkine'));
const threeLicense = await read('node_modules/three/LICENSE');
const mitGrant = threeLicense.slice(threeLicense.indexOf('Permission is hereby granted')).trim();
assert(mitGrant.includes('THE SOFTWARE IS PROVIDED'));
sections.push('Meshoptimizer decoder bundled by Three.js\n\nMIT License\n\nCopyright (C) 2016-2025, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)\n\n' + mitGrant);
const notice = sections.join('\n\n' + '='.repeat(72) + '\n\n') + '\n';
const outputs = new Map([
  ['THIRD_PARTY_NOTICES.txt', notice],
  ['public/licenses/THIRD_PARTY_NOTICES.txt', notice],
  ['public/licenses/CODE-MIT.txt', await read('LICENSE')],
  ['public/licenses/DATA_LICENSES.md', await read('DATA_LICENSES.md')],
  ['public/licenses/PROVENANCE.json', await read('docs/PROVENANCE.json')],
]);
for (const name of ['CC-BY-4.0.txt','CC-BY-SA-4.0.txt','ECORCHE-ATTRIBUTION.md','OPEN-ANATOMY-ATTRIBUTION.md','OPEN-ANATOMY-MODEL-LICENSE.md']) {
  outputs.set('public/licenses/' + name.replace(/\.md$/, '.txt'), await read('docs/' + name));
}
const check = process.argv.includes('--check');
for (const [file, content] of outputs) {
  if (check) assert.equal(await read(file), content, file + ' is stale. Run npm run notices.');
  else { await mkdir(new URL('public/licenses/', root), {recursive:true}); await writeFile(new URL(file,root),content); }
}
console.log(check ? 'License notices and public copies verified' : 'License notices generated');
