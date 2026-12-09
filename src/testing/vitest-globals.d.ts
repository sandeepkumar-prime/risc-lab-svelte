// The reference's specs use Jasmine-style globals (describe, it, expect) with no imports;
// the reference and reference-utc14 Vitest projects set globals: true. This tells the
// type checker about them without a "types" list in tsconfig.json (RISC-8, AC3).
/// <reference types="vitest/globals" />
