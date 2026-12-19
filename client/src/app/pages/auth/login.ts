import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { firstName } from '../../core/helpers';
import { Icon } from '../../shared/icon';
import { GoogleSignIn } from '../../shared/google-sign-in';
import { User } from '../../core/models';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, Icon, GoogleSignIn],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-page">
      <div class="auth-left">
        <div class="auth-left-content">
          <a routerLink="/" class="auth-logo"><app-icon name="pizza" [size]="28" />PizzaZone</a>
          @if (admin()) {
            <h2>Admin Portal</h2>
            <p>Manage pizzas, orders, toppings and customers.</p>
          } @else {
            <h2>Good to See You Again</h2>
            <p>Sign in to check on an order, reorder a favorite or update your details.</p>
          }
          <img src="https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600&q=80" alt="Delicious pizza" class="auth-hero-img" />
        </div>
      </div>

      <div class="auth-right">
        <div class="auth-form-container">
          <div class="auth-form-header">
            @if (admin()) {
              <h1>Admin Sign In</h1>
              <p>Use your admin email and password.</p>
            } @else {
              <h1>Sign In</h1>
              <p>New to PizzaZone? <a routerLink="/register">Create an account</a></p>
            }
          </div>

          @if (!admin()) {
            <app-google-sign-in text="signin_with" (signedIn)="welcome($event)" />
          }

          <form (ngSubmit)="submit()" class="auth-form" novalidate>
            <div class="form-group">
              <label for="email" class="form-label">Email Address</label>
              <div class="input-icon-wrap">
                <app-icon name="mail" [size]="17" class="input-icon" />
                <input id="email" type="email" name="email" [(ngModel)]="form.email" class="form-input input-with-icon"
                       placeholder="you@example.com" autocomplete="email" required />
              </div>
            </div>

            <div class="form-group">
              <label for="password" class="form-label">Password</label>
              <div class="input-icon-wrap">
                <app-icon name="lock" [size]="17" class="input-icon" />
                <input id="password" [type]="showPwd() ? 'text' : 'password'" name="password" [(ngModel)]="form.password"
                       class="form-input input-with-icon input-with-toggle" placeholder="Your password"
                       autocomplete="current-password" required />
                <button type="button" class="pwd-toggle" (click)="showPwd.set(!showPwd())"
                        [attr.aria-label]="showPwd() ? 'Hide password' : 'Show password'">
                  <app-icon [name]="showPwd() ? 'eye-off' : 'eye'" [size]="17" />
                </button>
              </div>
            </div>

            <button type="submit" class="btn btn-primary btn-lg auth-submit" [disabled]="loading()">
              @if (loading()) { <div class="spinner spinner-sm"></div> Signing in... } @else { Sign In }
            </button>
          </form>

          @if (admin()) {
            <div class="auth-alt">
              <a routerLink="/login" class="btn btn-outline btn-lg" style="width: 100%; justify-content: center">Customer sign in</a>
            </div>
          } @else {
            <div class="auth-divider"><span>or</span></div>
            <div class="auth-alt">
              <a routerLink="/register" class="btn btn-outline btn-lg" style="width: 100%; justify-content: center">Create an Account</a>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class LoginPage {
  /** Set by authGuard when it redirects here (?returnUrl=/checkout). */
  readonly returnUrl = input<string>();
  /** True on /admin/login (route data): email and password only, admins only. */
  readonly admin = input(false);

  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  protected form = { email: '', password: '' };
  protected showPwd = signal(false);
  protected loading = signal(false);

  /** After email or Google sign-in: greet and go back to where the user came from */
  protected welcome(user: User) {
    if (this.admin() && user.role !== 'admin') {
      this.auth.logout();
      this.toast.error('This page is for admins. Customers sign in on the main sign-in page.');
      return;
    }
    this.toast.success(`Welcome back, ${firstName(user.name)}!`);
    // Only follow same-site relative paths
    const back = this.returnUrl();
    const target = user.role === 'admin' ? '/admin' : back?.startsWith('/') && !back.startsWith('//') ? back : '/';
    this.router.navigateByUrl(target, { replaceUrl: true });
  }

  async submit() {
    if (!this.form.email || !this.form.password) {
      this.toast.error('Fill in all fields');
      return;
    }
    this.loading.set(true);
    try {
      this.welcome(await this.auth.login(this.form.email, this.form.password));
    } catch (err) {
      this.toast.error((err as Error).message);
    } finally {
      this.loading.set(false);
    }
  }
}
