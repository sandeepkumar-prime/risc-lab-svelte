#!/bin/sh
# Side-by-side, new side: the reference's own shell-navigation, mobile and auth specs (byte-identical,
# risc-lab cba2465) run against the new app at origin/main 40e15b8, nothing deferred.
# The reference side is RISC-6's recorded run at cba2465 (docs/cards/RISC-6-e2e-baseline.txt): all pass.
set +e
cd /w
npm ci --no-audit --no-fund > /out/npm-ci.log 2>&1; echo "npm ci: $?" > /out/summary.txt
npx playwright test e2e/shell-navigation.spec.ts e2e/ref-mobile.spec.ts e2e/auth.spec.ts > /out/e2e.log 2>&1; echo "e2e: $?" >> /out/summary.txt
