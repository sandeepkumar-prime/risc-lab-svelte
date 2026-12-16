#!/bin/bash
# Tess, RISC-28 Verify: the whitespace render check, then the sensitivity run.
rm -rf /work && cp -r /src /work && cd /work || exit 1
git config --global --add safe.directory '*'
npm ci --no-audit --no-fund > /out/mut-npm.log 2>&1
npx playwright install chromium > /out/mut-pw.log 2>&1
mkdir -p src/zz-sbs
cp /h/new-zz-ws.svelte.spec.ts src/zz-sbs/zz-ws.svelte.spec.ts
cp /h/sbs-inputs.ts src/zz-sbs/zz-sbs-inputs.ts
cp /h/ser.ts src/zz-sbs/zz-ser.ts
cp /h/vitest.sbs.config.ts vitest.sbs.config.ts
npx vitest --run --config vitest.sbs.config.ts --project sbs-UTC > /out/ws-UTC.log 2>&1 || echo "FAILED ws" > /out/ws-status.txt
rm -rf src/zz-sbs vitest.sbs.config.ts
cp /main/src/lib/format.ts /main-format.ts
npx vitest --run src/acceptance/risc-28 > /out/mut-head-control.log 2>&1 && echo "head control: pass" > /out/mut-result.txt || echo "head control: FAIL" > /out/mut-result.txt
node /h/mutate.mjs /h/port /out/mut-result.txt > /out/mut-run.log 2>&1
echo done >> /out/mut-status.txt
