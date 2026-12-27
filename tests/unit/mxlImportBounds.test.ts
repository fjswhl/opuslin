import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { parseDirectScoreFile } from '@/engine/scoreImport';
import { LocalizedError } from '@/i18n';

const MINIMAL_SCORE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <work><work-title>MXL Bounds Test</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>1</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>whole</type>
      </note>
    </measure>
  </part>
</score-partwise>`;

const CONTAINER_XML = `<?xml version="1.0" encoding="UTF-8"?>
<container>
  <rootfiles>
    <rootfile full-path="score.musicxml"/>
  </rootfiles>
</container>`;

interface ZipInputEntry {
  name: string;
  data: Uint8Array;
  method?: 0 | 8;
  rawCompressed?: Uint8Array;
}

function buildZip(entries: ZipInputEntry[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const cdParts: Uint8Array[] = [];
  const encoder = new TextEncoder();
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const method = entry.method ?? 8;
    const payload = entry.rawCompressed ?? (method === 8 ? deflateRawSync(entry.data) : entry.data);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lhView = new DataView(lh.buffer);
    lhView.setUint32(0, 0x04034b50, true);
    lhView.setUint16(4, 20, true);
    lhView.setUint16(8, method, true);
    lhView.setUint32(18, payload.length, true);
    lhView.setUint32(22, entry.data.length, true);
    lhView.setUint16(26, nameBytes.length, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, payload);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cdView = new DataView(cd.buffer);
    cdView.setUint32(0, 0x02014b50, true);
    cdView.setUint16(4, 20, true);
    cdView.setUint16(6, 20, true);
    cdView.setUint16(10, method, true);
    cdView.setUint32(20, payload.length, true);
    cdView.setUint32(24, entry.data.length, true);
    cdView.setUint16(28, nameBytes.length, true);
    cdView.setUint32(42, offset, true);
    cd.set(nameBytes, 46);

    cdParts.push(cd);
    offset += lh.length + payload.length;
  }

  const cdOffset = offset;
  const cdSize = cdParts.reduce((sum, p) => sum + p.length, 0);

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(8, entries.length, true);
  eocdView.setUint16(10, entries.length, true);
  eocdView.setUint32(12, cdSize, true);
  eocdView.setUint32(16, cdOffset, true);

  const total = cdOffset + cdSize + eocd.length;
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of [...localParts, ...cdParts, eocd]) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

function toMxlFile(bytes: Uint8Array, name = 'test.mxl'): File {
  return new File([bytes as BlobPart], name, { type: 'application/vnd.recordare.musicxml' });
}

describe('MXL ZIP bounded decompression and header validation', () => {
  it('imports a valid deflate-compressed .mxl archive with container.xml', async () => {
    const zip = buildZip([
      { name: 'META-INF/container.xml', data: Buffer.from(CONTAINER_XML, 'utf8'), method: 8 },
      { name: 'score.musicxml', data: Buffer.from(MINIMAL_SCORE_XML, 'utf8'), method: 8 },
    ]);

    const parsed = await parseDirectScoreFile(toMxlFile(zip, 'valid.mxl'));
    expect(parsed.kind).toBe('musicxml');
    expect(parsed.title).toBe('MXL Bounds Test');
    expect(parsed.noteCount).toBe(1);
  });

  it('imports a valid stored .mxl archive without container.xml via fallback', async () => {
    const zip = buildZip([
      { name: 'fallback.xml', data: Buffer.from(MINIMAL_SCORE_XML, 'utf8'), method: 0 },
    ]);

    const parsed = await parseDirectScoreFile(toMxlFile(zip, 'stored-fallback.mxl'));
    expect(parsed.kind).toBe('musicxml');
    expect(parsed.title).toBe('MXL Bounds Test');
    expect(parsed.noteCount).toBe(1);
  });

  it('does not decompress unreferenced entries when container.xml selects a valid rootfile', async () => {
    const bombBytes = deflateRawSync(Buffer.alloc(70 * 1024 * 1024, 0x20));
    const zip = buildZip([
      { name: 'META-INF/container.xml', data: Buffer.from(CONTAINER_XML, 'utf8'), method: 8 },
      { name: 'unused-bomb.xml', data: Buffer.alloc(1), method: 8, rawCompressed: bombBytes },
      { name: 'score.musicxml', data: Buffer.from(MINIMAL_SCORE_XML, 'utf8'), method: 8 },
    ]);

    const parsed = await parseDirectScoreFile(toMxlFile(zip, 'decoy.mxl'));
    expect(parsed.kind).toBe('musicxml');
    expect(parsed.noteCount).toBe(1);
  });

  it('rejects high-ratio deflate expansion (70 MiB payload) with a LocalizedError', async () => {
    const padLen = 70 * 1024 * 1024 - Buffer.byteLength(MINIMAL_SCORE_XML, 'utf8');
    const scoreBuf = Buffer.concat([
      Buffer.from(MINIMAL_SCORE_XML, 'utf8'),
      Buffer.alloc(padLen, 0x20),
    ]);
    const zip = buildZip([
      { name: 'META-INF/container.xml', data: Buffer.from(CONTAINER_XML, 'utf8'), method: 8 },
      { name: 'score.musicxml', data: scoreBuf, method: 8 },
    ]);

    expect(zip.byteLength).toBeLessThan(200 * 1024);
    await expect(parseDirectScoreFile(toMxlFile(zip, 'oversized-test.mxl'))).rejects.toThrow(
      LocalizedError,
    );
  });

  it('rejects a stored entry exceeding the uncompressed byte cap', async () => {
    const oversizedStored = new Uint8Array(16 * 1024 * 1024 + 1024);
    oversizedStored.set(Buffer.from(MINIMAL_SCORE_XML, 'utf8'));
    const zip = buildZip([{ name: 'score.musicxml', data: oversizedStored, method: 0 }]);

    await expect(parseDirectScoreFile(toMxlFile(zip, 'oversized-stored.mxl'))).rejects.toThrow(
      LocalizedError,
    );
  });

  it('rejects archives exceeding the central-directory entry count cap', async () => {
    const entries: ZipInputEntry[] = [];
    for (let i = 0; i < 257; i++) {
      entries.push({ name: `f${i}.txt`, data: Buffer.from('x', 'utf8'), method: 0 });
    }
    const zip = buildZip(entries);

    await expect(parseDirectScoreFile(toMxlFile(zip, 'many-entries.mxl'))).rejects.toThrow(
      LocalizedError,
    );
  });

  it('rejects archives with out-of-bounds cdOffset, localHeaderOff, bad local signature, or out-of-bounds compSize', async () => {
    const baseZip = buildZip([
      { name: 'score.musicxml', data: Buffer.from(MINIMAL_SCORE_XML, 'utf8'), method: 0 },
    ]);
    const eocdOffset = baseZip.length - 22;

    // 1. Out-of-bounds cdOffset
    const badCdOffset = new Uint8Array(baseZip);
    new DataView(badCdOffset.buffer).setUint32(eocdOffset + 16, baseZip.length + 100, true);
    await expect(parseDirectScoreFile(toMxlFile(badCdOffset, 'bad-cd-off.mxl'))).rejects.toThrow(
      LocalizedError,
    );

    const cdOffset = new DataView(baseZip.buffer).getUint32(eocdOffset + 16, true);

    // 2. Out-of-bounds localHeaderOff
    const badLhOffset = new Uint8Array(baseZip);
    new DataView(badLhOffset.buffer).setUint32(cdOffset + 42, baseZip.length + 50, true);
    await expect(parseDirectScoreFile(toMxlFile(badLhOffset, 'bad-lh-off.mxl'))).rejects.toThrow(
      LocalizedError,
    );

    // 3. Invalid local header signature
    const badLhSig = new Uint8Array(baseZip);
    new DataView(badLhSig.buffer).setUint32(0, 0xdeadbeef, true);
    await expect(parseDirectScoreFile(toMxlFile(badLhSig, 'bad-lh-sig.mxl'))).rejects.toThrow(
      LocalizedError,
    );

    // 4. Out-of-bounds compSize (dataStart + compSize > bytes.length)
    const badCompSize = new Uint8Array(baseZip);
    new DataView(badCompSize.buffer).setUint32(cdOffset + 20, baseZip.length * 2, true);
    await expect(parseDirectScoreFile(toMxlFile(badCompSize, 'bad-comp-size.mxl'))).rejects.toThrow(
      LocalizedError,
    );
  });
});
