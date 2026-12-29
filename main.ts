// SPDX-License-Identifier: MIT
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const name = readdirSync("/input")[0];
const buf = readFileSync("/input/" + name);
const len = buf.length;

// Open-addressing hash table of lines already seen (scanning backwards,
// so the first time a line is met is its last occurrence). The table
// starts small and grows at 70% load: zeroing a table sized to the file
// costs more CPU than the grows it saves, and each line's hash is kept
// so a grow never re-reads the line's bytes. Measured on the practice
// file plus synthetic identifier/word/log/long/code files, this sizing
// ran about 13% faster in total than sizing the table to len/4 upfront.
let cap = 1 << 14;
while (cap < len / 24) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let ends = new Int32Array(cap);
let hashes = new Int32Array(cap);
let used = 0;

function grow(): void {
  const oldStarts = starts;
  const oldEnds = ends;
  const oldHashes = hashes;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  ends = new Int32Array(cap);
  hashes = new Int32Array(cap);
  for (let i = 0; i < oldStarts.length; i++) {
    const s = oldStarts[i];
    if (s < 0) continue;
    let slot = oldHashes[i] & mask;
    while (starts[slot] >= 0) slot = (slot + 1) & mask;
    starts[slot] = s;
    ends[slot] = oldEnds[i];
    hashes[slot] = oldHashes[i];
  }
}

// Kept lines are compacted in place against the end of the buffer:
// kept bytes never exceed the bytes already scanned, so the write
// region never overruns the unread region.
let write = len;
let end = len; // exclusive, just past the LF of the current line
while (end > 0) {
  const lf = buf.lastIndexOf(10, end - 2);
  const s = lf + 1;
  const e = end - 1; // line bytes are buf[s..e)
  const n = e - s;
  let h = Math.imul(n, 2654435761);
  if (n <= 64) {
    // Identifiers of one length with the same beginning differ in the
    // middle, so short lines are hashed over every byte.
    for (let i = s; i < e; i++) h = Math.imul(h ^ buf[i], 16777619);
  } else {
    const step = n >> 4;
    for (let i = s; i < e; i += step) h = Math.imul(h ^ buf[i], 16777619);
    h = Math.imul(h ^ buf[e - 1], 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  let slot = h & mask;
  let seen = false;
  for (;;) {
    const os = starts[slot];
    if (os < 0) break;
    if (ends[slot] - os === n) {
      let same = true;
      for (let i = 0; i < n; i++) {
        if (buf[os + i] !== buf[s + i]) {
          same = false;
          break;
        }
      }
      if (same) {
        seen = true;
        break;
      }
    }
    slot = (slot + 1) & mask;
  }
  if (!seen) {
    write -= end - s;
    if (n < 32) {
      for (let i = n; i >= 0; i--) buf[write + i] = buf[s + i];
    } else {
      buf.copy(buf, write, s, end);
    }
    // The table points at the moved copy: later writes land at smaller
    // addresses, so those bytes are never overwritten, unlike the
    // line's original place.
    starts[slot] = write;
    ends[slot] = write + (e - s);
    hashes[slot] = h;
    if (++used * 10 > cap * 7) grow();
  }
  end = s;
}

writeFileSync("/output/" + name.slice(0, -2) + "out", buf.subarray(write));
