import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { User } from './models';

export const TOKEN_KEY = 'pizzazone_token';
const USER_KEY = 'pizzazone_user';

/** Session state (replaces React AuthContext). Same localStorage keys, so existing sessions carry over. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);

  readonly user = signal<User | null>(this.restore());
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly isLoggedIn = computed(() => this.user() !== null);

  private restore(): User | null {
    const token = localStorage.getItem(TOKEN_KEY);
    const stored = localStorage.getItem(USER_KEY);
    if (!token || !stored) return null;
    try {
      return JSON.parse(stored) as User;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }

  private save(token: string, user: User) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.user.set(user);
  }

  async login(email: string, password: string) {
    const data = await this.api.auth.login({ email, password });
    this.save(data.token, data.user);
    return data.user;
  }

  async register(form: { name: string; email: string; phone?: string; password: string; confirmPassword: string }) {
    const data = await this.api.auth.register(form);
    this.save(data.token, data.user);
    return data.user;
  }

  /** Sign in with Google: the server verifies Google's ID token and returns our own session token */
  async loginWithGoogle(credential: string) {
    const data = await this.api.auth.google(credential);
    this.save(data.token, data.user);
    return data.user;
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.user.set(null);
  }

  updateUser(updated: Partial<User>) {
    const current = this.user();
    if (!current) return;
    const merged = { ...current, ...updated };
    localStorage.setItem(USER_KEY, JSON.stringify(merged));
    this.user.set(merged);
  }
}
