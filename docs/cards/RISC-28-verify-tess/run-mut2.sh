#!/bin/bash
# Tess, RISC-28 Verify: the replacement icon mutant, the port's check error, and AC7 warning and error on head itself.
rm -rf /work && cp -r /src /work && cd /work || exit 1
git config --global --add safe.directory '*'
npm ci --no-audit --no-fund > /out/mut2-npm.log 2>&1
npx playwright install chromium > /out/mut2-pw.log 2>&1
cp /main/src/lib/format.ts /main-format.ts
# AC7 on head: a warning only, then an error only, appended to the change's Badge (not read).
cp src/lib/components/Badge.svelte /tmp/Badge.orig
npm run check > /out/mut2-check-head.log 2>&1; echo "AC7 head as is: exit $?" > /out/mut2-result.txt
printf '\n<img src="x.png">\n' >> src/lib/components/Badge.svelte
npm run check > /out/mut2-check-warn.log 2>&1; echo "AC7 head + warning only: exit $? $(grep -o 'svelte-check found.*' /out/mut2-check-warn.log)" >> /out/mut2-result.txt
cp /tmp/Badge.orig src/lib/components/Badge.svelte
printf '\n<script module lang="ts">\n\tconst tessWrong: number = "x";\n</script>\n' >> src/lib/components/Badge.svelte
npm run check > /out/mut2-check-err.log 2>&1; echo "AC7 head + type error: exit $? $(grep -o 'svelte-check found.*' /out/mut2-check-err.log)" >> /out/mut2-result.txt
cp /tmp/Badge.orig src/lib/components/Badge.svelte
node /h/mutate.mjs /h/port /out/mut2-result.txt "icon alert" > /out/mut2-run.log 2>&1
grep -B2 -A8 "Error" /out/mut2-run.log | head -0
echo done >> /out/mut2-status.txt
