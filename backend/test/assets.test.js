const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');

test('the README gallery and local documentation links resolve', () => {
  const root = resolve(__dirname, '../..');
  const readme = readFileSync(resolve(root, 'README.md'), 'utf8');
  const photos = [...readme.matchAll(/!\[.*?\]\(([^)]+)\)/g)].map(match => match[1]);
  assert.equal(new Set(photos).size, 7);
  for (const path of photos) {
    assert.match(path, /^\.\/docs\/screenshots\/[\w-]+\.jpg$/);
    const bytes = readFileSync(resolve(root, path));
    assert.equal(bytes.readUInt16BE(0), 0xffd8, path);
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, path);
  }
  for (const doc of [readme, readFileSync(resolve(root, 'ApiDocs.md'), 'utf8')]) {
    for (const [, target] of doc.matchAll(/\]\((\.\/[^)]+)\)/g)) {
      assert.ok(existsSync(resolve(root, target)), target);
    }
  }
});
