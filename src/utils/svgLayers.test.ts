import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSvgMarkup, moveItemInList, STARTER_LAYERED_TEMPLATES } from './svgLayers';

test('starter layered templates include multiple <g> layers and editable <text> nodes', () => {
  assert.ok(STARTER_LAYERED_TEMPLATES.length >= 2);
  for (const tpl of STARTER_LAYERED_TEMPLATES) {
    const svg = extractSvgMarkup(tpl.svg);
    assert.ok(svg);
    assert.ok((svg.match(/<g\b/g) ?? []).length >= 3);
    assert.ok((svg.match(/<text\b/g) ?? []).length >= 3);
  }
});

test('moveItemInList reorders layers safely and guards bounds', () => {
  const list = ['bg', 'frame', 'text'];
  assert.deepEqual(moveItemInList(list, 1, 'up'), ['frame', 'bg', 'text']);
  assert.deepEqual(moveItemInList(list, 1, 'down'), ['bg', 'text', 'frame']);
  assert.deepEqual(moveItemInList(list, 0, 'up'), ['bg', 'frame', 'text']);
  assert.deepEqual(moveItemInList(list, 2, 'down'), ['bg', 'frame', 'text']);
});
