// The reference's CaseService (core/services/case.service.ts), ported for RISC-36: only `list`, the one case call
// the alert investigation page makes ("Add to existing case"), with the old toParams rules (toQuery). The cases
// card adds the rest.
import { api } from '../http/api';
import type { Case, ListQuery, Paged } from '../models';
import { toQuery } from './http-params';

export const cases = {
	/** A newer load cancels an older one through `signal`, as the old page's switchMap did. */
	list: (query: ListQuery, signal?: AbortSignal) =>
		api.get<Paged<Case>>(`/api/cases${toQuery(query as Record<string, unknown>)}`, signal ? { signal } : undefined)
};
