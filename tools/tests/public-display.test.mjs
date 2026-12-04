import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { descendants, ordered, validateData } from '../../js/public-display.js';

function unit(id, parent_id = null, kind = 'committee', display_order = 0) {
  return {
    id, parent_id, kind, display_order, name: `조직 ${id}`,
    positions: [{ title: '담당', names: ['예시이름'], display_order: 0 }],
  };
}

function organization() {
  return { year: 2027, as_of: '2027-01-01', units: [unit('committee'), unit('department', 'committee', 'department')] };
}

function cells() {
  return {
    year: 2027, as_of: '2027-01-01',
    districts: [{
      id: 'district', name: '예시교구', leaders: ['교구장예시'],
      zones: [{
        id: 'zone', name: '예시구역', leaders: ['구역장예시'], instructors: ['인도자예시'],
        members: [['예시가', '예시나'], ['예시다']],
      }],
    }],
  };
}

test('accepts latest DB organization and keeps the response unchanged', () => {
  const data = organization();
  const copy = structuredClone(data);
  assert.equal(validateData(data, 'organization'), data);
  assert.deepEqual(data, copy);
});

test('rejects society, district, and zone units in the public organization chart', () => {
  for (const kind of ['society', 'district', 'zone']) {
    const data = organization();
    data.units[0].kind = kind;
    assert.throws(() => validateData(data, 'organization'), /invalid_public_response/);
  }
});

test('rejects missing parents, cycles, and duplicate unit identifiers', () => {
  const invalid = [
    [unit('a', 'missing')],
    [unit('a', 'b'), unit('b', 'a')],
    [unit('a'), unit('a')],
  ];
  for (const units of invalid) {
    assert.throws(() => validateData({ ...organization(), units }, 'organization'), /invalid_public_response/);
  }
});

test('keeps household couples together and does not infer a couple from names', () => {
  const data = cells();
  assert.equal(validateData(data, 'cells'), data);
  assert.deepEqual(data.districts[0].zones[0].members, [['예시가', '예시나'], ['예시다']]);
});

test('permits empty DB results, vacant roles, and zones with no members', () => {
  assert.doesNotThrow(() => validateData({ ...organization(), units: [] }, 'organization'));
  assert.doesNotThrow(() => validateData({ ...cells(), districts: [] }, 'cells'));
  const data = cells();
  data.districts[0].leaders = [];
  Object.assign(data.districts[0].zones[0], { leaders: [], instructors: [], members: [] });
  assert.doesNotThrow(() => validateData(data, 'cells'));
});

test('rejects malformed, empty-household, and duplicate-zone responses', () => {
  const malformed = cells();
  malformed.districts[0].zones[0].members = [['예시가', 42]];
  const empty = cells();
  empty.districts[0].zones[0].members = [[]];
  const duplicate = cells();
  duplicate.districts[0].zones.push(structuredClone(duplicate.districts[0].zones[0]));
  for (const data of [malformed, empty, duplicate, { ...cells(), year: '2027' }, { ...cells(), as_of: 'not-a-date' }]) {
    assert.throws(() => validateData(data, 'cells'), /invalid_public_response/);
  }
});

test('sorts siblings by DB display order without modifying the source', () => {
  const source = [unit('z', null, 'committee', 2), unit('b'), unit('a')];
  assert.deepEqual(ordered(source).map(item => item.id), ['a', 'b', 'z']);
  assert.deepEqual(source.map(item => item.id), ['z', 'b', 'a']);
});

test('renders descendants in hierarchy order, including nested departments', () => {
  const root = unit('root');
  const units = [root, unit('second', 'root', 'department', 2), unit('nested', 'first', 'department'), unit('first', 'root', 'department')];
  assert.deepEqual(descendants(root, units).map(item => item.id), ['first', 'nested', 'second']);
});

test('all four entry pages are standalone, not indexed, and use the shared renderer', async () => {
  const pageVersions = new Set();
  for (const [file, kind, layout] of [
    ['organization.html', 'organization', 'mobile'],
    ['organization-tv.html', 'organization', 'tv'],
    ['districts.html', 'cells', 'mobile'],
    ['districts-tv.html', 'cells', 'tv'],
  ]) {
    const html = await readFile(new URL(`../../${file}`, import.meta.url), 'utf8');
    assert.ok(html.includes(`data-display="${kind}" data-layout="${layout}"`));
    assert.match(html, /name="robots" content="noindex, nofollow"/);
    assert.match(html, /type="module" src="js\/public-display\.js\?v=[\w-]+"/);
    assert.match(html, /href="css\/public-display\.css\?v=[\w-]+"/);
    const versions = [...html.matchAll(/public-display\.(?:js|css)\?v=([\w-]+)/g)].map(match => match[1]);
    assert.equal(new Set(versions).size, 1, `${file}: CSS and JS share one cache version`);
    pageVersions.add(versions[0]);
    assert.doesNotMatch(html, /<nav\b|id="primaryNav"|user-scalable=no|maximum-scale=/);
    const controls = ['text-smaller', 'text-reset', 'text-larger'].map(id => html.includes(`id="${id}"`));
    assert.deepEqual(controls, Array(3).fill(layout === 'mobile'), `${file}: text-size controls only on mobile pages`);
    assert.match(html, /id="refresh"/);
  }
  assert.equal(pageVersions.size, 1, 'all four pages must reference the same asset version');
});
