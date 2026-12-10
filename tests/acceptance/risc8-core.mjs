// Helpers for the RISC-8 acceptance checks (core models, utils and mock back end).
// The SHA-256 values are of the reference application risc-lab at commit cba2465,
// with exactly the framework edits listed in docs/cards/RISC-8.md (Plan, Design
// step 2) applied, and nothing else:
//   - mock/mock-db.service.ts: `import { Injectable } from '@angular/core';` and
//     `@Injectable({ providedIn: 'root' })` removed;
//   - mock/mock-api.ts: `import { HttpParams } ...` removed, `: HttpParams` -> `: URLSearchParams`;
//   - src/testing/api-harness.ts: `import { HttpParams } ...` removed, imports
//     '../app/core/...' -> '../lib/core/...', `new HttpParams({ fromObject: X })` ->
//     `new URLSearchParams(X)`.
// Every other file, the ten spec files included, is the reference's byte for byte.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { exists, path, root } from './files.mjs';

export const specs = {
	'src/lib/core/utils/fuzzy-match.spec.ts': '49f1f8ded79ccbc5836152cabefedf4564648c7b9f0a646fdeae668b30d65168',
	'src/lib/core/utils/risk-scoring.spec.ts': '0243518521592658d4519bf82780da8307aa50db672b9d2d6c260915eed0a513',
	'src/lib/core/utils/rule-engine.spec.ts': '265e4e17e93f8fa56ff4cddfade3c9a63278a202e0c0126472cc52da038a55c6',
	'src/lib/core/utils/workflow-prng.spec.ts': '52c0ea499129aecb13e2e3292a1630b940b0c7603eeb739eef4da2217a853d30',
	'src/lib/core/mock/seed.spec.ts': '92ce0736611e89a691f7c4a51b9527d5b89dc57373eb7fdd3ce3f27b7dca67e5',
	'src/lib/core/mock/mock-db.service.spec.ts': '4f5d388e3d89be62335e4dc12512aba84b26481e5acfbdda22a223e5ea3dac9f',
	'src/lib/core/mock/mock-api.auth-dashboard.spec.ts': '1135157931c9d84d485723a23b1e3e075c9353caeb28e56103db399ba71ed56f',
	'src/lib/core/mock/mock-api.alerts-cases.spec.ts': 'd47aacfa8576ba3b67625e0d69ad6e0f9af89644f6e5fffe9fd48614b8702c7b',
	'src/lib/core/mock/mock-api.customers.spec.ts': 'ca9bbd6e09e9dc82c84c5de2bfca3234dac58a9a4ca09b8f4f5cd4dfaa9618cb',
	'src/lib/core/mock/mock-api.compliance.spec.ts': 'ad64f06cc00a1d5f7c20c2ecdcb3367e67d83e7cb87d24b0a80c89dd78156ea0'
};

export const sources = {
	'src/lib/core/models/index.ts': 'd0bfdfb89055a6cd0914d0d4cd37fedec06611f69794833649322e6797b4e229',
	'src/lib/core/utils/fuzzy-match.ts': 'bb80eb2c1d00384a08bd87f552b0ac94f85a712b82d1e5baf033a736fdd85017',
	'src/lib/core/utils/prng.ts': 'afec168eaf5fe1a5fd17b323de20744782da3159432700b391857ecd03f5d878',
	'src/lib/core/utils/risk-scoring.ts': '9ddd63a12707cc478e4fef94a1054b8f91a4ec8f2d8ac006c04586eb1f3ae8f5',
	'src/lib/core/utils/rule-engine.ts': '324680d38d6697666ce7ba0844c970f8715d5174df04fe5f98dd611421583344',
	'src/lib/core/utils/workflow.ts': '7e5f8d21e976dbe72cc159ebe417b5537ac5959d6fe8375293c38588d4d339fc',
	'src/lib/core/mock/seed.ts': '8816e3db5545952befee751f5abbfcd7e05bd103f37696286c544db844fecda3',
	'src/lib/core/mock/reference-data.ts': '1a907b1111b7a8164e503721af0425a5fc9e2f25565f6d3bd5cae9f2b60c43ab',
	// Edited: decorator and its import removed.
	'src/lib/core/mock/mock-db.service.ts': '84d0b894547e596c79a636fbb913c42f9169c91de00251e855e9af38c6b5812f',
	// Edited: HttpParams -> URLSearchParams.
	'src/lib/core/mock/mock-api.ts': '1b99edc083befb4e7f53cce5b4d901657ae6db1bf116a4bb5f93f275cd2aa619',
	// Edited: HttpParams -> URLSearchParams, import paths.
	'src/testing/api-harness.ts': 'ff123332029f6cfb2682e164575696df84ff670e18af749fd88f5f47f757cdc2'
};

export function sha256(relativePath) {
	return createHash('sha256').update(readFileSync(path(relativePath))).digest('hex');
}

// Every file under a folder of the repository, as repository-relative paths with '/'.
export function filesUnder(relativeFolder) {
	if (!exists(relativeFolder)) return [];
	const found = [];
	const walk = (dir) => {
		for (const name of readdirSync(dir)) {
			const full = join(dir, name);
			if (statSync(full).isDirectory()) walk(full);
			else found.push(relative(root, full).split('\\').join('/'));
		}
	};
	walk(path(relativeFolder));
	return found.sort();
}
