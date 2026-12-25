import { inflateRawSync } from 'node:zlib';

/** The parts of a .docx (a zip), read from its central directory. */
export function parcalar(zip: Buffer): Map<string, string> {
  const son = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = zip.readUInt32LE(son + 16);
  const out = new Map<string, string>();
  for (let n = zip.readUInt16LE(son + 10); n > 0; n--) {
    const yontem = zip.readUInt16LE(p + 10);
    const boy = zip.readUInt32LE(p + 20);
    const adBoy = zip.readUInt16LE(p + 28);
    const yerel = zip.readUInt32LE(p + 42);
    const ad = zip.toString('utf8', p + 46, p + 46 + adBoy);
    const bas = yerel + 30 + zip.readUInt16LE(yerel + 26) + zip.readUInt16LE(yerel + 28);
    const veri = zip.subarray(bas, bas + boy);
    out.set(ad, (yontem === 8 ? inflateRawSync(veri) : veri).toString('utf8'));
    p += 46 + adBoy + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
  return out;
}
