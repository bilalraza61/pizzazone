import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { DateTimePipe, PricePipe, StatusClassPipe } from '../../core/format.pipes';
import { ORDER_STATUSES, itemCountLabel, orderNumber, orderStatus, orderTotal } from '../../core/helpers';
import { DashboardStats, OrderStatus } from '../../core/models';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, Icon, PricePipe, DateTimePipe, StatusClassPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading() && !stats()) {
      <div class="admin-loading-wrap"><div class="spinner"></div></div>
    } @else {
      @let s = stats();
      <div class="admin-dashboard-page">
        <div class="admin-page-header">
          <div>
            <h2>Overview</h2>
            <p class="admin-page-desc">Revenue, orders and kitchen activity at a glance.</p>
          </div>
          <div class="header-actions">
            <button (click)="fetch()" class="btn btn-outline btn-sm" title="Refresh data"><app-icon name="refresh-cw" [size]="14" /> Refresh</button>
            <a routerLink="/admin/pizzas" class="btn btn-primary btn-sm"><app-icon name="plus-circle" [size]="15" /> Add Pizza</a>
          </div>
        </div>

        <!-- KPI Cards -->
        <div class="admin-stats-grid">
          <div class="card admin-stat-card">
            <div class="admin-stat-icon revenue-icon"><app-icon name="dollar-sign" [size]="24" /></div>
            <div class="admin-stat-info">
              <span class="stat-title">Revenue</span>
              <strong class="stat-number">{{ s?.totalRevenue ?? 0 | price }}</strong>
              <span class="stat-badge-trend positive"><app-icon name="trending-up" [size]="12" /> Confirmed sales</span>
              @if (s?.deliverySavings) {
                <span class="stat-savings">{{ s!.deliverySavings! | price }} free delivery given · {{ s!.freeDeliveryOrders }} order{{ s!.freeDeliveryOrders === 1 ? '' : 's' }}</span>
              }
            </div>
          </div>
          <div class="card admin-stat-card">
            <div class="admin-stat-icon orders-icon"><app-icon name="shopping-bag" [size]="24" /></div>
            <div class="admin-stat-info">
              <span class="stat-title">Orders</span>
              <strong class="stat-number">{{ s?.totalOrders ?? 0 }}</strong>
              <span class="stat-badge-trend neutral">All time</span>
            </div>
          </div>
          <div class="card admin-stat-card">
            <div class="admin-stat-icon customers-icon"><app-icon name="users" [size]="24" /></div>
            <div class="admin-stat-info">
              <span class="stat-title">Customers</span>
              <strong class="stat-number">{{ s?.totalCustomers ?? 0 }}</strong>
              <span class="stat-badge-trend neutral">Registered</span>
            </div>
          </div>
          <div class="card admin-stat-card">
            <div class="admin-stat-icon pizzas-icon"><app-icon name="pizza" [size]="24" /></div>
            <div class="admin-stat-info">
              <span class="stat-title">Pizzas</span>
              <strong class="stat-number">{{ s?.totalPizzas ?? 0 }}</strong>
              <span class="stat-badge-trend neutral">On the menu</span>
            </div>
          </div>
        </div>

        <!-- Quick Operations -->
        <div class="admin-quick-bar card">
          <div class="quick-bar-title">Shortcuts</div>
          <div class="quick-bar-buttons">
            <a routerLink="/admin/orders" [queryParams]="{ status: 'Pending' }" class="quick-pill"><app-icon name="clock" [size]="15" /> Pending Orders</a>
            <a routerLink="/admin/orders" class="quick-pill"><app-icon name="shopping-bag" [size]="15" /> All Orders</a>
            <a routerLink="/admin/pizzas" class="quick-pill"><app-icon name="pizza" [size]="15" /> Edit Menu</a>
            <a routerLink="/admin/users" class="quick-pill"><app-icon name="users" [size]="15" /> Customers</a>
          </div>
        </div>

        <!-- Recent Orders -->
        <div class="card admin-table-card">
          <div class="table-header-row">
            <div>
              <h3>Recent Orders</h3>
              <p>The five most recent orders.</p>
            </div>
            <a routerLink="/admin/orders" class="btn btn-outline btn-sm">All Orders <app-icon name="arrow-right" [size]="14" /></a>
          </div>

          @if (!s?.recentOrders?.length) {
            <div class="empty-state" style="padding: 40px 0">
              <div class="empty-icon">📦</div>
              <p>No orders yet</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Placed</th><th>Status</th><th>Update</th>
                  </tr>
                </thead>
                <tbody>
                  @for (order of s!.recentOrders; track order._id) {
                    @let st = orderStatus(order);
                    <tr>
                      <td><strong class="order-mono-id">{{ orderNumber(order) }}</strong></td>
                      <td>
                        <div class="customer-cell">
                          <strong>{{ order.customer?.name || order.deliveryAddress?.name || 'Guest Customer' }}</strong>
                          <span>{{ order.customer?.email || order.deliveryAddress?.phone }}</span>
                        </div>
                      </td>
                      <td><span class="items-count-badge">{{ itemCountLabel(order) }}</span></td>
                      <td>
                        <strong class="price-text">{{ orderTotal(order) | price }}</strong>
                        @if (order.deliverySavings) {
                          <span class="free-tag" [title]="'Free delivery saved the customer ' + (order.deliverySavings | price)">Free delivery</span>
                        }
                      </td>
                      <td><span class="date-text">{{ order.createdAt | dateTime }}</span></td>
                      <td><span class="status-badge {{ st | statusClass }}">{{ st }}</span></td>
                      <td>
                        <select class="status-select-sm" [value]="st" (change)="changeStatus(order._id, $any($event.target).value)" aria-label="Change status">
                          @for (opt of statuses; track opt) { <option [value]="opt" [selected]="opt === st">{{ opt }}</option> }
                        </select>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class AdminDashboard {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  protected stats = signal<DashboardStats | null>(null);
  protected loading = signal(true);
  protected readonly statuses = ORDER_STATUSES;
  protected readonly orderStatus = orderStatus;
  protected readonly orderTotal = orderTotal;
  protected readonly itemCountLabel = itemCountLabel;
  protected readonly orderNumber = orderNumber;

  constructor() {
    this.fetch();
  }

  async fetch() {
    this.loading.set(true);
    try {
      const res = await this.api.users.dashboard();
      this.stats.set(res.data);
    } catch {
      this.toast.error("Couldn't load dashboard");
    } finally {
      this.loading.set(false);
    }
  }

  async changeStatus(orderId: string, status: OrderStatus) {
    try {
      await this.api.orders.updateStatus(orderId, status);
      this.toast.success(`Status: ${status}`);
      this.stats.update((prev) =>
        prev && { ...prev, recentOrders: prev.recentOrders.map((o) => (o._id === orderId ? { ...o, status } : o)) },
      );
    } catch (err) {
      this.toast.error((err as Error).message || 'Update failed');
    }
  }
}
