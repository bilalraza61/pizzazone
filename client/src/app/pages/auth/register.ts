import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { firstName } from '../../core/helpers';
import { Icon, IconName } from '../../shared/icon';
import { GoogleSignIn } from '../../shared/google-sign-in';
import { User } from '../../core/models';

type Field = 'name' | 'email' | 'phone' | 'password' | 'confirmPassword';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink, Icon, GoogleSignIn],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-page">
      <div class="auth-left">
        <div class="auth-left-content">
          <a routerLink="/" class="auth-logo"><app-icon name="pizza" [size]="28" />PizzaZone</a>
          <h2>Create Your Account</h2>
          <p>Check out faster, follow every order as it happens and keep your favorites one tap away.</p>
          <img src="https://images.unsplash.com/photo-1566843972142-a7fcb70de55a?w=600&q=80" alt="Hot pizza" class="auth-hero-img" />
        </div>
      </div>

      <div class="auth-right">
        <div class="auth-form-container">
          <div class="auth-form-header">
            <h1>Sign Up</h1>
            <p>Already have an account? <a routerLink="/login">Sign in</a></p>
          </div>

          <app-google-sign-in text="signup_with" (signedIn)="googleWelcome($event)" />

          <form (ngSubmit)="submit()" class="auth-form" novalidate>
            @for (f of textFields; track f.id) {
              <div class="form-group">
                <label [for]="f.id" class="form-label">{{ f.label }}</label>
                <div class="input-icon-wrap">
                  <app-icon [name]="f.icon" [size]="17" class="input-icon" />
                  <input [id]="f.id" [type]="f.type" [name]="f.id" [(ngModel)]="form[f.id]" (ngModelChange)="clearError(f.id)"
                         class="form-input input-with-icon" [class.error]="errors()[f.id]" [placeholder]="f.placeholder"
                         [attr.autocomplete]="f.autocomplete" />
                </div>
                @if (errors()[f.id]) { <p class="form-error">{{ errors()[f.id] }}</p> }
              </div>
            }

            <div class="form-group">
              <label for="password" class="form-label">Password</label>
              <div class="input-icon-wrap">
                <app-icon name="lock" [size]="17" class="input-icon" />
                <input id="password" [type]="showPwd() ? 'text' : 'password'" name="password" [(ngModel)]="form.password"
                       (ngModelChange)="clearError('password')" class="form-input input-with-icon input-with-toggle"
                       [class.error]="errors().password" placeholder="8+ chars, letters & numbers" autocomplete="new-password" />
                <button type="button" class="pwd-toggle" (click)="showPwd.set(!showPwd())"
                        [attr.aria-label]="showPwd() ? 'Hide password' : 'Show password'">
                  <app-icon [name]="showPwd() ? 'eye-off' : 'eye'" [size]="17" />
                </button>
              </div>
              @if (errors().password) { <p class="form-error">{{ errors().password }}</p> }
            </div>

            <div class="form-group">
              <label for="confirmPassword" class="form-label">Confirm Password</label>
              <div class="input-icon-wrap">
                <app-icon name="lock" [size]="17" class="input-icon" />
                <input id="confirmPassword" [type]="showPwd() ? 'text' : 'password'" name="confirmPassword"
                       [(ngModel)]="form.confirmPassword" (ngModelChange)="clearError('confirmPassword')"
                       class="form-input input-with-icon" [class.error]="errors().confirmPassword"
                       placeholder="Repeat your password" autocomplete="new-password" />
              </div>
              @if (errors().confirmPassword) { <p class="form-error">{{ errors().confirmPassword }}</p> }
            </div>

            <button type="submit" class="btn btn-primary btn-lg auth-submit" [disabled]="loading()">
              @if (loading()) { <div class="spinner spinner-sm"></div> Creating account... } @else { Create Account }
            </button>
          </form>

          <p class="auth-terms">We use your details only to process and deliver your orders.</p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterPage {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  protected form: Record<Field, string> = { name: '', email: '', phone: '', password: '', confirmPassword: '' };
  protected errors = signal<Partial<Record<Field, string>>>({});
  protected showPwd = signal(false);
  protected loading = signal(false);

  protected readonly textFields: { id: Field; label: string; type: string; placeholder: string; icon: IconName; autocomplete: string }[] = [
    { id: 'name', label: 'Full Name', type: 'text', placeholder: 'Your full name', icon: 'user', autocomplete: 'name' },
    { id: 'email', label: 'Email Address', type: 'email', placeholder: 'you@example.com', icon: 'mail', autocomplete: 'email' },
    { id: 'phone', label: 'Phone Number (optional)', type: 'tel', placeholder: '(212) 555-0123', icon: 'phone', autocomplete: 'tel' },
  ];

  clearError(field: Field) {
    if (this.errors()[field]) this.errors.update((e) => ({ ...e, [field]: '' }));
  }

  private validate() {
    const f = this.form;
    const e: Partial<Record<Field, string>> = {};
    if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Please enter a valid email';
    if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
    else if (!/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'Password needs a letter and a number';
    if (f.password !== f.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  }

  /** Google sign-up/sign-in (new or existing customer) */
  protected googleWelcome(user: User) {
    this.toast.success(`Welcome, ${firstName(user.name)}! 🍕`);
    this.router.navigateByUrl('/', { replaceUrl: true });
  }

  async submit() {
    const errs = this.validate();
    if (Object.keys(errs).length > 0) {
      this.errors.set(errs);
      return;
    }
    this.loading.set(true);
    try {
      const { name, email, phone, password, confirmPassword } = this.form;
      const user = await this.auth.register({ name: name.trim(), email: email.trim(), phone: phone.trim(), password, confirmPassword });
      this.toast.success(`Welcome, ${firstName(user.name)}! 🍕`);
      this.router.navigateByUrl('/');
    } catch (err) {
      this.toast.error((err as Error).message);
    } finally {
      this.loading.set(false);
    }
  }
}
