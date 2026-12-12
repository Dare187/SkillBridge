import { describe, expect, it } from "vitest";
import { zipLooksSafe } from "./zip-guard";

/** A minimal ZIP with one stored entry that claims the given uncompressed size. */
function zip(uncompressed: number): Uint8Array {
  const name = Buffer.from("word/document.xml");
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50, 0);
  cd.writeUInt32LE(uncompressed, 24);
  cd.writeUInt16LE(name.length, 28);
  const cdOffset = local.length + name.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cd.length + name.length, 12);
  eocd.writeUInt32LE(cdOffset, 16);
  return new Uint8Array(Buffer.concat([local, name, cd, name, eocd]));
}

describe("zip bomb guard", () => {
  it("accepts a normal archive", () => expect(zipLooksSafe(zip(10_000))).toBe(true));
  it("rejects an archive that expands to too much data", () => expect(zipLooksSafe(zip(4_000_000_000))).toBe(false));
  it("rejects data that isn't a zip", () => expect(zipLooksSafe(new Uint8Array(100))).toBe(false));
});
