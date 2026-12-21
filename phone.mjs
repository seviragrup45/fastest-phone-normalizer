// Fastest Phone Normalizer: one pass over the input bytes.
//
// The seven steps of the brief are applied to each line exactly as
// written: drop a well-formed extension tail, reject any character
// that is not a digit, one leading +, or noise, take at most one
// international prefix (+, 00 or 011), read ten bare digits starting
// 2-9 as a North American number, then check the calling code
// against the table of 46 codes, drop one trunk 0 where the table
// gives one, and check the national number's length and first digit
// (Italy keeps a leading 0; +1 must start 2-9). Anything else is
// INVALID. No strings are built per line: digits land in a reused
// byte array and answers are written into one output buffer.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// [calling code, has trunk 0, mask of allowed national lengths]
// Bit L of the mask is set when a national number of L digits is
// allowed, so Nigeria (8 or 10, never 9) is 256 + 1024 = 1280.
const COUNTRIES = [
  [1, 0, 1024], [20, 1, 1792], [27, 1, 512], [30, 0, 1024],
  [31, 1, 512], [32, 1, 768], [33, 1, 512], [34, 0, 512],
  [39, 0, 4032], [40, 1, 512], [41, 1, 512], [44, 1, 1536],
  [45, 0, 256], [46, 1, 896], [47, 0, 256], [48, 0, 512],
  [49, 1, 4032], [51, 1, 768], [52, 0, 1024], [55, 1, 3072],
  [56, 0, 512], [60, 1, 1792], [61, 1, 512], [64, 1, 1792],
  [65, 0, 256], [66, 1, 768], [81, 1, 1536], [82, 1, 1792],
  [84, 1, 1536], [86, 1, 3072], [90, 1, 1024], [91, 1, 1024],
  [92, 1, 1536], [94, 1, 512], [212, 1, 512], [234, 1, 1280],
  [254, 1, 512], [351, 0, 512], [353, 1, 896], [380, 1, 512],
  [420, 0, 512], [852, 0, 256], [886, 1, 768], [966, 1, 512],
  [971, 1, 768], [972, 1, 768],
];

// table is indexed by the first three digits of the rest of the
// number. No calling code begins with another, so each three-digit
// prefix belongs to at most one code: 100-199 to +1, 440-449 to +44,
// 234 to +234 alone. The entry packs the length mask, plus 4096 when
// the country has a trunk 0, plus the code's length times 8192, so
// one lookup settles the country. A zero entry means no code fits.
const table = new Int32Array(1000);
for (const [code, trunk, mask] of COUNTRIES) {
  const info = mask + trunk * 4096;
  if (code < 10) {
    for (let t = code * 100; t < code * 100 + 100; t++) {
      table[t] = info + 8192;
    }
  } else if (code < 100) {
    for (let t = code * 10; t < code * 10 + 10; t++) {
      table[t] = info + 16384;
    }
  } else {
    table[code] = info + 24576;
  }
}

const inputName = readdirSync("/input")[0];
const input = readFileSync("/input/" + inputName);
const n = input.length;
// Worst case per line is "INVALID\n" for an empty line, so eight
// output bytes per input byte always suffice.
const output = Buffer.allocUnsafe(n * 8 + 16);
let o = 0;

const digits = new Uint8Array(64);
let digitCount = 0;
let plus = 0;
let invalid = 0;

const INVALID_LINE = new Uint8Array([73, 78, 86, 65, 76, 73, 68, 10]);

function writeInvalid() {
  output.set(INVALID_LINE, o);
  o += 8;
}

function finishLine() {
  if (invalid || digitCount === 0) {
    writeInvalid();
    return;
  }
  let start = 0;
  if (!plus) {
    if (digits[0] === 0) {
      if (digitCount >= 2 && digits[1] === 0) {
        start = 2; // 00 international prefix
      } else if (
        digitCount >= 3 && digits[1] === 1 && digits[2] === 1
      ) {
        start = 3; // 011 international prefix
      } else {
        writeInvalid(); // trunk 0 with no country named
        return;
      }
    } else if (digitCount === 10 && digits[0] >= 2) {
      // Ten bare digits are a North American national number.
      output[o++] = 43; // +
      output[o++] = 49; // 1
      for (let i = 0; i < 10; i++) output[o++] = digits[i] + 48;
      output[o++] = 10;
      return;
    }
  }
  const rest = digitCount - start;
  // The shortest valid rest is a 2-digit code plus a 6-digit national
  // number (Italy, Germany); the longest is a 3-digit code, a trunk
  // 0 and an 11-digit national number. A calling code never begins
  // with 0, so a 0 here (a second prefix, say) is INVALID outright
  // rather than a code with a leading zero.
  if (rest < 8 || rest > 15 || digits[start] === 0) {
    writeInvalid();
    return;
  }
  const packed =
    table[digits[start] * 100 + digits[start + 1] * 10 + digits[start + 2]];
  if (!packed) {
    writeInvalid();
    return;
  }
  const codeLength = packed >> 13;
  const info = packed & 8191;
  const code = codeLength === 1
    ? digits[start]
    : codeLength === 2
    ? digits[start] * 10 + digits[start + 1]
    : digits[start] * 100 + digits[start + 1] * 10 + digits[start + 2];
  let national = start + codeLength;
  if (info >= 4096 && national < digitCount && digits[national] === 0) {
    national++; // drop exactly one trunk 0
  }
  const nationalLength = digitCount - national;
  if (
    nationalLength < 6 || nationalLength > 11 ||
    ((info >> nationalLength) & 1) === 0
  ) {
    writeInvalid();
    return;
  }
  const first = digits[national];
  if (code === 1) {
    if (first < 2) {
      writeInvalid();
      return;
    }
  } else if (first === 0 && code !== 39) {
    writeInvalid();
    return;
  }
  output[o++] = 43; // +
  if (national === start + codeLength) {
    // No trunk 0 was dropped: code and national number are one run.
    for (let i = start; i < digitCount; i++) output[o++] = digits[i] + 48;
  } else {
    for (let i = start; i < start + codeLength; i++) {
      output[o++] = digits[i] + 48;
    }
    for (let i = national; i < digitCount; i++) {
      output[o++] = digits[i] + 48;
    }
  }
  output[o++] = 10;
}

// Validate an extension tail starting at i (a letter or #). Returns
// the index of the line's LF, or n at end of file. Sets invalid when
// the tail is not exactly: marker, spaces/tabs, 1-6 digits,
// spaces/tabs, end of line. Markers: x, ext, ext., extension, #,
// letters in any case.
function scanTail(i) {
  let end = i;
  while (end < n && input[end] !== 10) end++;
  const lineEnd = end;
  if (end > i && input[end - 1] === 13) end--; // CR of a CR LF ending
  let p = i;
  const c = input[p];
  if (c === 35) {
    p++; // #
  } else if ((c | 32) === 120) {
    p++; // x
  } else if (
    (c | 32) === 101 && // e
    p + 2 < end &&
    (input[p + 1] | 32) === 120 && // x
    (input[p + 2] | 32) === 116 // t
  ) {
    if (p + 3 < end && input[p + 3] === 46) {
      p += 4; // ext.
    } else if (
      p + 8 < end &&
      (input[p + 3] | 32) === 101 && // e
      (input[p + 4] | 32) === 110 && // n
      (input[p + 5] | 32) === 115 && // s
      (input[p + 6] | 32) === 105 && // i
      (input[p + 7] | 32) === 111 && // o
      (input[p + 8] | 32) === 110 // n
    ) {
      p += 9; // extension
    } else {
      p += 3; // ext
    }
  } else {
    invalid = 1;
    return lineEnd;
  }
  while (p < end && (input[p] === 32 || input[p] === 9)) p++;
  let extensionDigits = 0;
  while (p < end && input[p] >= 48 && input[p] <= 57) {
    p++;
    extensionDigits++;
  }
  while (p < end && (input[p] === 32 || input[p] === 9)) p++;
  if (extensionDigits < 1 || extensionDigits > 6 || p !== end) {
    invalid = 1;
  }
  return lineEnd;
}

for (let i = 0; i < n; i++) {
  const c = input[i];
  if (c >= 48 && c <= 57) {
    digits[digitCount++] = c - 48;
  } else if (c === 10) {
    finishLine();
    digitCount = 0;
    plus = 0;
    invalid = 0;
  } else if (
    c === 32 || c === 9 || c === 45 || c === 46 || c === 47 ||
    c === 40 || c === 41
  ) {
    // Noise: space, tab, hyphen, dot, slash, brackets.
  } else if (c === 43) {
    if (plus || digitCount > 0) invalid = 1; // second +, or + after a digit
    plus = 1;
  } else if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 35) {
    i = scanTail(i) - 1; // resume at the LF, which finishes the line
  } else if (c === 13 && (i + 1 === n || input[i + 1] === 10)) {
    // CR of a CR LF ending, not part of the line.
  } else {
    invalid = 1;
  }
}
// A final line without its LF still gets an answer; the empty piece
// after a trailing LF does not.
if (n > 0 && input[n - 1] !== 10) finishLine();

const outputName = inputName.endsWith(".in")
  ? inputName.slice(0, -3) + ".out"
  : inputName + ".out";
writeFileSync("/output/" + outputName, output.subarray(0, o));
