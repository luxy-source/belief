import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, createZipArchive, normalizeZipPath } from './zipBuilder';

test('normalizes safe paths and blocks traversal', () => {
  assert.equal(normalizeZipPath('src/App.tsx'), 'src/App.tsx');
  assert.equal(normalizeZipPath('/src\\index.css'), 'src/index.css');
  assert.equal(normalizeZipPath('../secret.env'), null);
  assert.equal(normalizeZipPath('src/../../etc/passwd'), null);
  assert.equal(normalizeZipPath(''), null);
});

test('builds valid ZIP archive buffer with PK signatures and expected entry count', () => {
  const hello = Buffer.from('Halo Bilif!', 'utf8');
  const archive = createZipArchive([
    { path: 'README.md', content: hello },
    { path: '../blocked.txt', content: Buffer.from('nope', 'utf8') },
    { path: 'src/test.txt', content: Buffer.from('liquid glass', 'utf8') },
  ]);

  // Local file header signature PK\x03\x04
  assert.equal(archive.readUInt32LE(0), 0x04034b50);

  // End of Central Directory sits at tail (22 bytes)
  const eocdOffset = archive.length - 22;
  assert.equal(archive.readUInt32LE(eocdOffset), 0x06054b50);
  assert.equal(archive.readUInt16LE(eocdOffset + 10), 2); // traversal entry skipped
  assert.equal(crc32(Buffer.from('123456789', 'utf8')), 0xcbf43926);
});
