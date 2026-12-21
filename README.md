# One Byte Pass — Fastest Phone Normalizer

[![make.fun · u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/seviragrup45/fastest-phone-normalizer/rank.svg)](https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/seviragrup45/fastest-phone-normalizer/reward.svg)](https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

Bounty: https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984

`main.ts` (Node 22, built-in modules only) imports `phone.mjs`,
which reads the one file in `/input` and writes one answer per line
to `/output/<id>.out`: the number in E.164 form, or `INVALID`.

The scan is a single pass over the input bytes with no per-line
strings. Digits land in a reused byte array while noise is skipped
and an extension tail is validated and dropped; each finished line
then takes at most one international prefix (`+`, `00` or `011`),
reads ten bare digits starting 2–9 as a North American number, and
checks the calling code against the brief's table of 46 codes in
one lookup keyed by the first three digits. One trunk `0` is
dropped where the table gives one, Italy keeps its leading `0`,
and the national number's length and first digit are checked
against the table before the answer is written into one output
buffer.

Licensed under MIT; see the LICENSE file beside this one.
