#!/bin/sh
# RISC-6 sensitivity check: each acceptance test must fail when the thing it guards is broken.
# Works only on throwaway copies in a scratch folder, never on the card branch or risc-lab.
#
# Usage: sh docs/cards/RISC-6-sensitivity.sh <scratch dir> <card branch worktree> <risc-lab clone> <facts.md>
# It makes <scratch>/repo (clone of the card branch), <scratch>/clone (clone of the risc-lab clone)
# and <scratch>/facts.md, breaks one thing at a time, runs the check, and restores.

S=$1 WORK=$2 SRC_CLONE=$3 SRC_FACTS=$4
[ -n "$SRC_FACTS" ] || { echo "usage: $0 <scratch> <worktree> <risc-lab clone> <facts.md>" >&2; exit 2; }
CHECK="$WORK/docs/cards/RISC-6-check.sh"
rm -rf "$S/repo" "$S/clone"
mkdir -p "$S"
git clone -q "$WORK" "$S/repo"
git -C "$S/repo" branch -q main origin/main
git clone -q "$SRC_CLONE" "$S/clone"
cp "$SRC_FACTS" "$S/facts.md"
CARD="$S/repo/docs/cards/RISC-6.md"
LIST="$S/repo/docs/cards/RISC-6-e2e-baseline.txt"
BAD=0

run() { sh "$CHECK" --repo "$S/repo" --facts "$S/facts.md" --clone "$S/clone" --person-copy "$S/clone"; }
restore() { git -C "$S/repo" checkout -q -- . ; git -C "$S/repo" reset -q --hard HEAD; git -C "$S/clone" clean -qfd; git -C "$S/clone" checkout -q -- . ; cp "$SRC_FACTS" "$S/facts.md"; }
expect() { # $1 test that must fail, $2 description
  out=$(run)
  if echo "$out" | grep -q "^FAIL $1"; then echo "OK   $1 fails when: $2"; else echo "MISS $1 still passes when: $2"; BAD=1; fi
  restore
}

out=$(run); echo "$out" | grep -q '^FAIL' && { echo "copies do not pass before breaking:"; echo "$out"; exit 1; }
echo "OK   all four pass on the unbroken copies"

sed -i '' 's/TOTAL: 200 SUCCESS/TOTAL: 199 SUCCESS/' "$CARD";               expect AC1 "unit result changed to 199"
sed -i '' 's/252 passed/251 passed/' "$CARD";                               expect AC1 "e2e result changed to 251"
sed -i '' 's/cba2465/XXXXXXX/g' "$CARD";                                    expect AC1 "baseline commit removed"
sed -i '' '/npm run typecheck:e2e` |/d' "$CARD";                            expect AC1 "typecheck row removed"
sed -i '' '1d' "$LIST";                                                     expect AC2 "one test removed from the list"
sed -i '' 's/admin 16/admin 17/' "$CARD";                                   expect AC2 "per-file count disagrees with the list"
head -1 "$LIST" >> "$LIST"; sed -i '' '1d' "$LIST";                        expect AC2 "duplicate line"
git -C "$S/repo" rm -q --cached docs/cards/RISC-6-e2e-baseline.txt;         expect AC2 "list not tracked"
echo x > "$S/clone/stray.txt";                                              expect AC3 "file added in the clone"
echo x >> "$S/clone/package.json";                                          expect AC3 "file changed in the clone"
echo x > "$S/repo/src.txt"; git -C "$S/repo" add src.txt; git -C "$S/repo" commit -qm stray
                                                                            expect AC3 "card branch changes a file outside docs/cards"
git -C "$S/repo" reset -q --hard HEAD~1
sed -i '' 's/Reference gates/Gates/' "$S/facts.md";                         expect AC4 "gates heading removed from facts"
sed -i '' '/Bundle budgets/d' "$S/facts.md";                                expect AC4 "one gate removed from facts"
sed -i '' 's/Reference gates: none carried over/Reference gates: carried over/' "$CARD"; expect AC4 "card file no longer says none applies"

exit $BAD
