#!/bin/bash
# Sensitivity check for the fifth review's findings: each mutation must fail an AC3 test.
W=/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-13/work
F=$W/src/lib/customers/onboarding.ts
O=/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-13/sens5/orig.ts
cp "$F" "$O"
run() {
  cp "$O" "$F"
  perl -0pi -e "$1" "$F"
  if cmp -s "$F" "$O"; then echo "NOCHANGE: $1"; return; fi
  if (cd "$W" && npx vitest --run src/acceptance/risc-13 >/dev/null 2>&1); then echo "SURVIVED: $1"; else echo "caught: $1"; fi
}
run "s/adverseMedia: profile\.adverseMedia,/adverseMedia: false,/"
run "s/segment: profile\.segment,/segment: 'retail',/"
run "s/\(\?=\.\{1,254\}\\$\)//"
run "s/\(\?=\.\{1,64\}@\)//"
run "s/\{1,254\}/{1,253}/"
run "s/\{1,64\}@/{1,63}@/"
cp "$O" "$F"
cmp "$F" "$O" && echo "restored"
