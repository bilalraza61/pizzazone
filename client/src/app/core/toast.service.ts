import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

/** Minimal replacement for react-hot-toast. Rendered by <app-toaster>. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(message: string) { this.show('success', message); }
  error(message: string) { this.show('error', message); }

  dismiss(id: number) {
    this.toasts.update((t) => t.filter((x) => x.id !== id));
  }

  private show(type: Toast['type'], message: string) {
    const id = this.nextId++;
    this.toasts.update((t) => [...t.slice(-1), { id, type, message }]);
    // Quick confirmations; errors stay a little longer so they can be read
    setTimeout(() => this.dismiss(id), type === 'success' ? 1500 : 3000);
  }
}
