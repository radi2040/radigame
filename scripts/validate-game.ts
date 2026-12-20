import assert from 'node:assert/strict';
import {
  CHARACTERS,
  DEDUCTIONS,
  DOORS,
  EVIDENCE_LIST,
  LOCATIONS,
  PUZZLE_OBJECTS,
  TERMINALS,
} from '../src/game/storyData';

const locationIds = Object.keys(LOCATIONS);
assert.equal(locationIds.length, 13, 'Expected all 13 districts');

const evidenceIds = new Set(EVIDENCE_LIST.map((evidence) => evidence.id));
const uniqueEvidenceIds = new Set<string>();
for (const evidence of EVIDENCE_LIST) {
  assert(!uniqueEvidenceIds.has(evidence.id), `Duplicate evidence id: ${evidence.id}`);
  uniqueEvidenceIds.add(evidence.id);
  const location = LOCATIONS[evidence.location];
  assert(location, `Missing evidence location: ${evidence.location}`);
  assert(
    evidence.position.x >= location.bounds.minX &&
      evidence.position.x <= location.bounds.maxX &&
      evidence.position.z >= location.bounds.minZ &&
      evidence.position.z <= location.bounds.maxZ,
    `Evidence outside its district: ${evidence.id}`
  );
  for (const relation of evidence.relations ?? []) {
    assert(evidenceIds.has(relation.targetId), `Broken relation: ${evidence.id} -> ${relation.targetId}`);
  }
}

for (const deduction of DEDUCTIONS) {
  for (const evidenceId of deduction.pair) {
    assert(evidenceIds.has(evidenceId), `Broken deduction: ${deduction.id} -> ${evidenceId}`);
  }
}

for (const door of DOORS) {
  assert(LOCATIONS[door.location], `Door has missing source: ${door.id}`);
  assert(LOCATIONS[door.targetLocation], `Door has missing target: ${door.id}`);
  assert(door.targetSpawn, `Door has missing spawn: ${door.id}`);
}

for (const character of CHARACTERS) {
  assert(LOCATIONS[character.location], `Character has missing location: ${character.id}`);
  assert(character.nodes[character.startNode], `Character has missing start node: ${character.id}`);
}

for (const terminal of TERMINALS) {
  assert(LOCATIONS[terminal.location], `Terminal has missing location: ${terminal.id}`);
}

for (const puzzle of PUZZLE_OBJECTS) {
  assert(LOCATIONS[puzzle.location], `Puzzle has missing location: ${puzzle.id}`);
}

const reachable = new Set<string>(['plaza']);
let changed = true;
while (changed) {
  changed = false;
  for (const door of DOORS) {
    if (reachable.has(door.location) && !reachable.has(door.targetLocation)) {
      reachable.add(door.targetLocation);
      changed = true;
    }
  }
}
assert.equal(reachable.size, 13, `District graph unreachable: ${locationIds.filter((id) => !reachable.has(id)).join(', ')}`);

console.log(
  `Game data valid: ${locationIds.length} districts, ${DOORS.length} doors, ${EVIDENCE_LIST.length} clues, ${DEDUCTIONS.length} deductions`
);
