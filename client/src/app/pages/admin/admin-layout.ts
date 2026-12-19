import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { initial } from '../../core/helpers';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin-root">
      <!-- Sidebar -->
      <aside class="admin-sidebar">
        <div class="admin-brand">
          <div class="brand-logo"><app-icon name="pizza" [size]="24" /></div>
          <div class="brand-text">
            <span>Pizza<span class="brand-accent">Zone</span></span>
            <small class="admin-tag">ADMIN</small>
          </div>
        </div>

        <nav class="admin-nav">
          <span class="nav-group-label">MANAGE</span>
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="admin-nav-item">
            <app-icon name="layout-dashboard" [size]="18" /><span>Dashboard</span>
          </a>
          <a routerLink="/admin/pizzas" routerLinkActive="active" class="admin-nav-item">
            <app-icon name="pizza" [size]="18" /><span>Menu</span>
          </a>
          <a routerLink="/admin/toppings" routerLinkActive="active" class="admin-nav-item">
            <app-icon name="sliders-horizontal" [size]="18" /><span>Toppings</span>
          </a>
          <a routerLink="/admin/orders" routerLinkActive="active" class="admin-nav-item">
            <app-icon name="shopping-bag" [size]="18" /><span>Orders</span>
          </a>
          <a routerLink="/admin/users" routerLinkActive="active" class="admin-nav-item">
            <app-icon name="users" [size]="18" /><span>Customers</span>
          </a>

          <span class="nav-group-label" style="margin-top: 24px">STOREFRONT</span>
          <a href="/" class="admin-nav-item storefront-link" target="_blank" rel="noopener">
            <app-icon name="store" [size]="18" /><span>View Store</span>
          </a>
        </nav>

        <div class="admin-sidebar-footer">
          <div class="admin-user-pill">
            <div class="admin-avatar">{{ initial(auth.user()?.name) }}</div>
            <div class="admin-user-info">
              <strong class="admin-user-name">{{ auth.user()?.name }}</strong>
              <span class="admin-role-badge">Administrator</span>
            </div>
          </div>
          <button (click)="logout()" class="admin-logout-btn" title="Logout" aria-label="Logout">
            <app-icon name="log-out" [size]="16" />
          </button>
        </div>
      </aside>

      <!-- Main Content -->
      <div class="admin-main-wrap">
        <header class="admin-topbar">
          <div class="topbar-welcome">
            <app-icon name="shield-check" [size]="20" class="topbar-icon" />
            <span>PizzaZone Admin</span>
          </div>
          <div class="topbar-actions">
            <a routerLink="/" class="btn btn-outline btn-sm"><app-icon name="store" [size]="14" /> View Store</a>
          </div>
        </header>

        <main class="admin-content-inner">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AdminLayout {
  protected auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  protected readonly initial = initial;

  logout() {
    this.auth.logout();
    this.toast.success('Logged out');
    this.router.navigateByUrl('/admin/login');
  }
}
