// SPDX-License-Identifier: MIT
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const name = readdirSync("/input")[0];
const buf = readFileSync("/input/" + name);
const len = buf.length;

// Open-addressing hash table of lines already seen (scanning backwards,
// so the first time a line is met is its last occurrence).
let cap = 1 << 16;
while (cap < len / 4) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let ends = new Int32Array(cap);
let used = 0;

function hash(s: number, e: number): number {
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
  return h >>> 0;
}

function grow(): void {
  const oldStarts = starts;
  const oldEnds = ends;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  ends = new Int32Array(cap);
  for (let i = 0; i < oldStarts.length; i++) {
    const s = oldStarts[i];
    if (s < 0) continue;
    const e = oldEnds[i];
    let slot = hash(s, e) & mask;
    while (starts[slot] >= 0) slot = (slot + 1) & mask;
    starts[slot] = s;
    ends[slot] = e;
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
    if (++used * 2 > cap) grow();
  }
  end = s;
}

writeFileSync("/output/" + name.slice(0, -2) + "out", buf.subarray(write));
