import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

async function modelNodes(file) {
  const data = await readFile(
    new URL(`../public/models/${file}`, import.meta.url),
  );
  assert.equal(
    data.readUInt32LE(0),
    0x46546c67,
    `${file} must be a glTF binary`,
  );
  assert.equal(data.readUInt32LE(4), 2, `${file} must be glTF version 2`);
  assert.equal(
    data.readUInt32LE(8),
    data.byteLength,
    `${file} must be complete`,
  );
  const json = JSON.parse(
    data.subarray(20, 20 + data.readUInt32LE(12)).toString(),
  );
  return json.nodes;
}

const ecorche = JSON.parse(
  await readFile(new URL("../src/ecorche.json", import.meta.url)),
);
const anatomy = JSON.parse(
  await readFile(new URL("../src/organs.json", import.meta.url)),
);
const nodes = await modelNodes("ecorche.glb");
const names = new Set(nodes.map((node) => node.extras?.name || node.name));
for (const structure of ecorche) {
  assert(
    names.has(structure.name),
    `Missing Écorché structure ${structure.name}`,
  );
}
assert.equal(ecorche.length, 634);
assert(
  names.has("Sternocostal part of left pectoralis major"),
  "The initial selection must exist",
);
console.log(
  `Écorché — ${ecorche.length} catalog entries verified against the model`,
);

for (const sex of ["male", "female"]) {
  const model = await modelNodes(`anatomy-${sex}.glb`);
  const keys = new Set(model.map((node) => node.name));
  const structures = anatomy.filter(
    (structure) => !structure.sex || structure.sex === sex,
  );
  for (const structure of structures) {
    assert(
      keys.has(structure.key),
      `Missing ${sex} structure ${structure.key}`,
    );
    assert(
      /^#[0-9a-f]{6}$/i.test(structure.color),
      `Missing material color ${structure.key}`,
    );
  }
  console.log(
    `Open Anatomy ${sex} — ${structures.length} catalog entries and colors verified`,
  );
}
