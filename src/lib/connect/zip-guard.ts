/**
 * Guard against "zip bombs" in .docx files before they are unpacked: read the ZIP central directory
 * and refuse archives with too many entries or too much uncompressed data.
 */
export function zipLooksSafe(bytes: Uint8Array, { maxEntries = 2000, maxUncompressed = 50 * 1024 * 1024 } = {}): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory record: signature 0x06054b50, within the last 64 KB + 22 bytes.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return false;
  const entries = view.getUint16(eocd + 10, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  if (entries === 0xffff || cdOffset === 0xffffffff) return false; // ZIP64: not used by real .docx files
  if (entries > maxEntries || cdOffset >= bytes.length) return false;

  let total = 0;
  let p = cdOffset;
  for (let n = 0; n < entries; n++) {
    if (p + 46 > bytes.length || view.getUint32(p, true) !== 0x02014b50) return false;
    total += view.getUint32(p + 24, true);
    if (total > maxUncompressed) return false;
    p += 46 + view.getUint16(p + 28, true) + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
  }
  return true;
}
