import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root = new URL('../', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('docs/PROVENANCE.json',root),'utf8'));
assert.equal(manifest.schemaVersion,1);
for (const entry of manifest.files) {
  assert(!entry.path.includes('..') && !entry.path.startsWith('/'));
  const data = await readFile(new URL(entry.path,root));
  assert.equal(data.length,entry.size,entry.path + ' size changed');
  assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256,entry.path + ' hash changed');
  assert(['CC-BY-4.0','CC-BY-SA-4.0'].includes(entry.license));
}
for (const sex of ['male','female']) {
  const path = 'models/anatomy-' + sex + '.glb';
  const local = await readFile(new URL('public/' + path,root));
  const upstream = await readFile(new URL('node_modules/open-anatomy-3d/' + path,root));
  assert(local.equals(upstream),path + ' differs from pinned package');
}
const data = await readFile(new URL('src/data.ts',root),'utf8');
assert(data.startsWith('// SPDX-License-Identifier: CC-BY-SA-4.0'));
assert(!/origin\??:|insertion\??:|nerve\??:|action\??:/.test(data),'Detailed textbook prose must be reviewed before reintroduction');
console.log(manifest.files.length + ' source files and model copies verified');
