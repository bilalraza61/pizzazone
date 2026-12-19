import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { User } from '../core/models';

/* Minimal typings for Google Identity Services (https://developers.google.com/identity/gsi/web) */
interface GsiCredentialResponse { credential: string }
interface GsiId {
  initialize(cfg: { client_id: string; callback: (r: GsiCredentialResponse) => void; ux_mode?: 'popup'; auto_select?: boolean; cancel_on_tap_outside?: boolean }): void;
  renderButton(el: HTMLElement, opts: Record<string, string | number>): void;
}
declare global { interface Window { google?: { accounts: { id: GsiId } } } }

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let scriptLoad: Promise<void> | null = null;

/** Load Google's script once per page, only when Google sign-in is turned on */
const loadGsi = () =>
  (scriptLoad ??= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const s = document.createElement('script');
    s.src = GSI_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptLoad = null;
      reject(new Error('Could not load Google sign-in'));
    };
    document.head.appendChild(s);
  }));

/**
 * "Continue with Google" button. Hidden when the server has no GOOGLE_CLIENT_ID.
 * Google's own button is used (required by Google's branding rules); clicking it opens Google's popup,
 * and the ID token it returns is verified by our server before a session is created.
 */
@Component({
  selector: 'app-google-sign-in',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (enabled()) {
      <div class="google-signin" [class.busy]="busy()">
        <div #btn class="google-signin-btn" [attr.aria-busy]="busy()"></div>
        @if (busy()) { <div class="google-signin-overlay"><div class="spinner spinner-sm"></div> Signing in with Google...</div> }
      </div>
      <div class="auth-divider"><span>or use your email</span></div>
    }
  `,
  styles: `
    .google-signin { position: relative; display: flex; justify-content: center; min-height: 44px; }
    .google-signin-btn { display: flex; justify-content: center; width: 100%; }
    .google-signin-overlay {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 8px;
      background: rgba(255,255,255,0.85); border-radius: 999px; font-size: 14px; font-weight: 600; color: var(--charcoal);
    }
  `,
})
export class GoogleSignIn {
  /** Google's button wording: signin_with ("Sign in with Google"), signup_with, continue_with */
  readonly text = input<'signin_with' | 'signup_with' | 'continue_with'>('continue_with');
  readonly signedIn = output<User>();

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private host = inject(ElementRef<HTMLElement>);
  private btn = viewChild<ElementRef<HTMLDivElement>>('btn');

  protected enabled = signal(false);
  protected busy = signal(false);
  private clientId = '';
  private rendered = false;

  constructor() {
    // Render Google's button as soon as its container exists
    effect(() => {
      const el = this.btn()?.nativeElement;
      if (el && !this.rendered) {
        this.rendered = true;
        this.render(this.clientId);
      }
    });
    this.init();
  }

  private async init() {
    try {
      const { data } = await this.api.auth.googleConfig();
      if (!data.enabled || !data.clientId) return;
      await loadGsi();
      this.clientId = data.clientId;
      this.enabled.set(true);
    } catch {
      // Google sign-in is optional: if config or Google's script fails, the email form still works
    }
  }

  private render(clientId: string) {
    const el = this.btn()?.nativeElement;
    const gsi = window.google?.accounts?.id;
    if (!el || !gsi) return;
    gsi.initialize({
      client_id: clientId,
      ux_mode: 'popup',
      cancel_on_tap_outside: true,
      callback: (r) => this.onCredential(r.credential),
    });
    const width = Math.min(400, Math.max(220, Math.round(this.host.nativeElement.getBoundingClientRect().width || 320)));
    gsi.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: this.text(), logo_alignment: 'center', width });
  }

  private async onCredential(credential: string) {
    if (!credential || this.busy()) return;
    this.busy.set(true);
    try {
      this.signedIn.emit(await this.auth.loginWithGoogle(credential));
    } catch (err) {
      this.toast.error((err as Error).message || 'Google sign-in failed');
    } finally {
      this.busy.set(false);
    }
  }
}
