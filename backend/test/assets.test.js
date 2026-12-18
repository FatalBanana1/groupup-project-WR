const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');

test('the README gallery and local documentation links resolve', () => {
  const root = resolve(__dirname, '../..');
  const readme = readFileSync(resolve(root, 'README.md'), 'utf8');
  const images = [...readme.matchAll(/!\[.*?\]\(([^)]+)\)/g)].map(match => match[1]);
  const photos = images.filter(path => path.endsWith('.jpg'));
  const demos = images.filter(path => path.endsWith('.gif'));
  assert.equal(new Set(photos).size, 7);
  assert.equal(new Set(demos).size, 2);
  assert.equal(images.length, photos.length + demos.length);
  for (const path of photos) {
    assert.match(path, /^\.\/docs\/screenshots\/[\w-]+\.jpg$/);
    const bytes = readFileSync(resolve(root, path));
    assert.equal(bytes.readUInt16BE(0), 0xffd8, path);
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, path);
  }
  for (const path of demos) {
    assert.match(path, /^\.\/docs\/demos\/[\w-]+\.gif$/);
    const bytes = readFileSync(resolve(root, path));
    assert.equal(bytes.toString('ascii', 0, 6), 'GIF89a', path);
    assert.ok(bytes.includes('NETSCAPE2.0'), 'Missing animation loop in ' + path);
    assert.equal(bytes.at(-1), 0x3b, path);
  }
  for (const doc of [readme, readFileSync(resolve(root, 'ApiDocs.md'), 'utf8')]) {
    for (const [, target] of doc.matchAll(/\]\((\.\/[^)]+)\)/g)) {
      assert.ok(existsSync(resolve(root, target)), target);
    }
  }
});
