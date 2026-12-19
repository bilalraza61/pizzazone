import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

/** Top-right toast stack (styled like the old react-hot-toast setup). */
@Component({
  selector: 'app-toaster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toaster" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.toast-error]="t.type === 'error'" role="status" (click)="toast.dismiss(t.id)">
          <span class="toast-icon">{{ t.type === 'success' ? '✓' : '!' }}</span>
          <span>{{ t.message }}</span>
        </div>
      }
    </div>
  `,
  styles: `
    .toaster {
      position: fixed; top: 16px; right: 16px; z-index: 9999;
      display: flex; flex-direction: column; gap: 10px; align-items: flex-end;
      pointer-events: none; max-width: calc(100vw - 32px);
    }
    .toast {
      pointer-events: auto; cursor: pointer;
      display: flex; align-items: center; gap: 10px;
      background: #1D1D1D; color: #F8F8F8; border: 1px solid #333; border-radius: 12px;
      padding: 12px 16px; font-family: Inter, sans-serif; font-size: 14px; line-height: 1.4;
      box-shadow: 0 8px 24px rgba(0,0,0,0.25); max-width: 380px;
      animation: toastIn 0.25s ease-out;
    }
    .toast-icon {
      width: 20px; height: 20px; border-radius: 50%; flex-shrink: 0;
      display: grid; place-items: center; font-size: 12px; font-weight: 700;
      background: #22c55e; color: #fff;
    }
    .toast-error .toast-icon { background: #E63946; }
    @keyframes toastIn { from { opacity: 0; transform: translateY(-8px) scale(0.96); } }
    @media (max-width: 480px) { .toaster { left: 16px; align-items: stretch; } .toast { max-width: none; } }
  `,
})
export class Toaster {
  protected toast = inject(ToastService);
}
