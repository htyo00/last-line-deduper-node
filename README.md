# Last-Line Deduper: fastest Node 22 dedup

[![make.fun competition](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![make.fun rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/htyo00/last-line-deduper-node/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![make.fun reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/htyo00/last-line-deduper-node/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Keeps one copy of every distinct line of the input — the copy at its last
occurrence, in order of those last places — as fast as possible in Node 22.

`main.ts` scans the input bytes backwards (the first time a line is met is
its last occurrence), looks each line up in an open-addressing hash table
that compares all bytes on a hash match, and compacts kept lines in place
against the end of the buffer, so the answer is one slice written once.
Short lines are hashed over every byte, because identifiers of one length
with the same beginning differ only in the middle.
