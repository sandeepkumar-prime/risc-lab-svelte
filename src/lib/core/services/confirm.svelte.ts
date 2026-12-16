// Confirm questions, ported from the reference's core/services/confirm.service.ts (RISC-12).
// `ask` returns a Promise where the reference returned an rxjs stream: callers write
// `const r = await confirm.ask(...)`. Two agreed differences follow (docs/cards/RISC-12.md, Plan):
// a superseded question's promise is settled (the old stream never completed), and an answer
// given before anyone awaits is kept (the old Subject lost it).

export interface ConfirmOptions {
	title: string;
	message: string;
	confirmLabel?: string;
	cancelLabel?: string;
	danger?: boolean;
	/** When set, the dialog asks for a free-text comment and returns it. */
	commentLabel?: string;
	commentRequired?: boolean;
}

export interface ConfirmResult {
	confirmed: boolean;
	comment: string;
}

interface PendingConfirm {
	options: ConfirmOptions;
	settle: (result: ConfirmResult) => void;
}

export class ConfirmService {
	/** The open question, read by the confirm dialog; null when none is open. */
	pending = $state<PendingConfirm | null>(null);

	ask(options: ConfirmOptions): Promise<ConfirmResult> {
		// A new question answers the open one "not confirmed", as the reference did.
		this.pending?.settle({ confirmed: false, comment: '' });
		return new Promise<ConfirmResult>((settle) => {
			this.pending = { options, settle };
		});
	}

	resolve(confirmed: boolean, comment = ''): void {
		const pending = this.pending;
		if (!pending) return;
		this.pending = null;
		pending.settle({ confirmed, comment });
	}
}

/** The app's one confirm service. */
export const confirm = new ConfirmService();
