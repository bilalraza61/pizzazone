import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { FmtDatePipe, PricePipe } from '../../core/format.pipes';
import { initial } from '../../core/helpers';
import { User } from '../../core/models';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-admin-users',
  imports: [FormsModule, Icon, FmtDatePipe, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin-users-page">
      <div class="admin-page-header">
        <div>
          <h2>Customers</h2>
          <p class="admin-page-desc">Everyone who has created a customer account.</p>
        </div>
        <button (click)="fetch()" class="btn btn-outline btn-sm"><app-icon name="refresh-cw" [size]="14" /> Refresh</button>
      </div>

      <!-- Search -->
      <div class="card admin-filter-bar">
        <div class="admin-search-box" style="max-width: 450px">
          <app-icon name="search" [size]="16" class="search-icon" />
          <input type="text" placeholder="Search by name, email or phone" [ngModel]="search()" (ngModelChange)="search.set($event)" aria-label="Search customers" />
          @if (search()) {
            <button class="clear-btn" (click)="search.set('')" aria-label="Clear search"><app-icon name="x" [size]="14" /></button>
          }
        </div>
        <div class="users-tags">
          <div class="users-count-tag">Customers: <strong>{{ users().length }}</strong></div>
          @if (googleCount()) {
            <div class="users-count-tag users-google-tag" title="Customers who sign in with Google (including email accounts that linked Google)">Google sign-in <strong>{{ googleCount() }}</strong></div>
          }
          @if (totalSaved()) {
            <div class="users-count-tag users-saved-tag" title="Delivery fees waived by the free-delivery offer">Delivery saved <strong>{{ totalSaved() | price }}</strong></div>
          }
        </div>
      </div>

      <!-- Table -->
      <div class="card admin-table-card">
        @if (loading()) {
          <div class="admin-loading-wrap"><div class="spinner"></div></div>
        } @else if (filtered().length === 0) {
          <div class="empty-state" style="padding: 60px 0">
            <div class="empty-icon">👥</div>
            <h3>No matches</h3>
            <p>No customer matches that search.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="admin-table">
              <thead>
                <tr><th>Customer</th><th>Email</th><th>Phone</th><th>Orders</th><th>Delivery saved</th><th>Sign-in</th><th>Role</th><th>Joined</th></tr>
              </thead>
              <tbody>
                @for (u of filtered(); track u._id) {
                  <tr>
                    <td>
                      <div class="user-profile-cell">
                        <div class="user-table-avatar">{{ initial(u.name) }}</div>
                        <div>
                          <strong class="user-table-name">{{ u.name }}</strong>
                          <span class="user-table-id">ID: {{ u._id.slice(-6) }}</span>
                        </div>
                      </div>
                    </td>
                    <td><div class="user-email-cell"><app-icon name="mail" [size]="13" /><span>{{ u.email }}</span></div></td>
                    <td><div class="user-phone-cell"><app-icon name="phone" [size]="13" /><span>{{ u.phone || '—' }}</span></div></td>
                    <td>
                      <div class="user-orders-cell">
                        <strong>{{ u.orderCount || 0 }}</strong>
                        @if (u.totalSpent) { <span>{{ u.totalSpent | price }} spent</span> }
                      </div>
                    </td>
                    <td>
                      @if (u.deliverySavings) {
                        <span class="free-tag" title="Delivery fees this customer didn't pay thanks to free delivery">{{ u.deliverySavings | price }}</span>
                      } @else {
                        <span class="user-muted">—</span>
                      }
                    </td>
                    <td>
                      @switch (u.signIn) {
                        @case ('google') {
                          <span class="signin-pill signin-google" title="Signed up with Google, no password set"><span class="g-mark" aria-hidden="true"><svg viewBox="0 0 48 48" width="12" height="12"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-4 7-9.9 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg></span>Google</span>
                        }
                        @case ('both') {
                          <span class="signin-pill signin-google" title="Email account that has also linked Google"><span class="g-mark" aria-hidden="true"><svg viewBox="0 0 48 48" width="12" height="12"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.3 5.7c4.3-4 7-9.9 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg></span>Google + email</span>
                        }
                        @default {
                          <span class="signin-pill signin-email" title="Signs in with email and password"><app-icon name="mail" [size]="12" />Email</span>
                        }
                      }
                    </td>
                    <td><span class="role-pill customer-pill">Customer</span></td>
                    <td><div class="user-date-cell"><app-icon name="calendar" [size]="13" /><span>{{ u.createdAt | fmtDate }}</span></div></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class AdminUsers {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  protected users = signal<User[]>([]);
  protected loading = signal(true);
  protected search = signal('');
  protected readonly initial = initial;
  protected googleCount = computed(() => this.users().filter((u) => u.signIn === 'google' || u.signIn === 'both').length);
  protected totalSaved = computed(() => Math.round(this.users().reduce((sum, u) => sum + (u.deliverySavings || 0), 0) * 100) / 100);

  protected filtered = computed(() => {
    const term = this.search().toLowerCase();
    return this.users().filter((u) =>
      [u.name, u.email, u.phone].some((v) => (v || '').toLowerCase().includes(term)),
    );
  });

  constructor() {
    this.fetch();
  }

  async fetch() {
    this.loading.set(true);
    try {
      const res = await this.api.users.allUsers();
      this.users.set(res.data || []);
    } catch {
      this.toast.error("Couldn't load customers");
    } finally {
      this.loading.set(false);
    }
  }
}
