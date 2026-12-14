#!/bin/sh
# Runs in a prime-sensitivity copy: borrow the worktree's node_modules, sync SvelteKit, then run vitest on the given files.
set -e
[ -e node_modules ] || ln -s /Users/sandeep.kumar/prime/risc-lab-migration-programme/.prime/tmp/RISC-24/work/node_modules node_modules
npx svelte-kit sync >/dev/null
npx vitest run "$@"
