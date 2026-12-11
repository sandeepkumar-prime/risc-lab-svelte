#!/bin/sh
# Baseline of the new app on card/RISC-15 (origin/main 40e15b8), run inside Playwright's image.
set +e
cd /w
npm ci --no-audit --no-fund > /out/npm-ci.log 2>&1; echo "npm ci: $?" > /out/summary.txt
npm run check > /out/check.log 2>&1; echo "check: $?" >> /out/summary.txt
npm run typecheck:e2e > /out/typecheck-e2e.log 2>&1; echo "typecheck:e2e: $?" >> /out/summary.txt
npm run build > /out/build.log 2>&1; echo "build: $?" >> /out/summary.txt
node --test tests/acceptance/*.test.mjs > /out/acceptance.log 2>&1; echo "acceptance: $?" >> /out/summary.txt
node --test tests/build/*.test.mjs > /out/build-tests.log 2>&1; echo "build tests: $?" >> /out/summary.txt
npm run test:unit > /out/unit.log 2>&1; echo "unit: $?" >> /out/summary.txt
npm run test:e2e > /out/e2e.log 2>&1; echo "e2e: $?" >> /out/summary.txt
