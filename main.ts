// Entry point for the Fastest Phone Normalizer. The program itself
// lives in phone.mjs beside this file, so Node's type stripping at
// startup only has to read this one import; see phone.mjs for the
// one-pass byte scan that normalizes each line to E.164.
import "./phone.mjs";
