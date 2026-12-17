#!/bin/bash
# Sixth review: put each of the reviewer's three faults in, run the onboarding tests, restore.
W=/Users/sandeep.kumar/Prime/risc-lab-migration-programme/.prime/tmp/RISC-13/work
RULES="$W/src/lib/customers/onboarding.ts"
PAGE="$W/src/routes/(app)/customers/onboard/+page.svelte"
run() {
  npx --prefix "$W" vitest --run --root "$W" "src/routes/(app)/customers/onboard" src/acceptance/risc-13 2>&1 | grep -E "^ +(×|✓) |Tests  " | grep -E "×|Tests  "
}
mutate() { # file, perl expression, name
  cp "$1" "$1.bak"
  perl -0pi -e "$2" "$1"
  if cmp -s "$1" "$1.bak"; then echo "== $3: MUTATION NOT APPLIED"; else echo "== $3"; run; fi
  mv "$1.bak" "$1"
}
echo "== baseline"; run
mutate "$RULES" 's/if \(age < 0\)/if (age < -1)/' "age < 0 -> age < -1"
mutate "$PAGE" 's/(dirty = false;\n\t\ttouched = \{\};)/dirty = false;/' "startOver keeps touched"
mutate "$PAGE" 's/if \(!GROUPS\.every\(\(g\) => groupValid\(form, g, emailTaken\)\)\) \{\n\t\t\tmarkTouched\(GROUPS\);\n\t\t\treturn;\n\t\t\}\n//' "submit guard removed"
echo "== restored"; run
