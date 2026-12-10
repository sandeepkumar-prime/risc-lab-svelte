// Toast notifications, ported from the reference's core/services/toast.service.ts (RISC-12).
// The rxjs BehaviorSubject becomes a $state list; ids, the five-toast limit and the timeouts are kept.

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
	id: number;
	kind: ToastKind;
	title: string;
	message?: string;
}

/** Only the newest toasts are kept on screen. */
const MAX_TOASTS = 5;
const DEFAULT_TIMEOUT_MS = 4500;
const ERROR_TIMEOUT_MS = 7000;

export class ToastService {
	private seq = 0;
	toasts = $state<Toast[]>([]);

	show(kind: ToastKind, title: string, message?: string, timeoutMs = DEFAULT_TIMEOUT_MS): void {
		const toast: Toast = { id: ++this.seq, kind, title, message };
		this.toasts = [...this.toasts, toast].slice(-MAX_TOASTS);
		// As in the reference, the timer fires even if the toast was dismissed or dropped first; dismissing then does nothing.
		setTimeout(() => this.dismiss(toast.id), timeoutMs);
	}

	success(title: string, message?: string): void {
		this.show('success', title, message);
	}

	error(title: string, message?: string): void {
		this.show('error', title, message, ERROR_TIMEOUT_MS);
	}

	info(title: string, message?: string): void {
		this.show('info', title, message);
	}

	dismiss(id: number): void {
		this.toasts = this.toasts.filter((t) => t.id !== id);
	}
}

/** The app's one toast service. */
export const toast = new ToastService();
